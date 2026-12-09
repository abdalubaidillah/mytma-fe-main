"use client";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Role } from "@/app/(protected)/admin/manage-roles/page";
import { buttonVariants } from "@/components/ui/button";

interface DeleteRoleModalProps {
    role: Role | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function DeleteRoleModal({
    role,
    open,
    onOpenChange,
}: DeleteRoleModalProps) {
    const queryClient = useQueryClient();

    const deleteRole = useMutation({
        mutationKey: ["delete-role"],
        mutationFn: async (id: string) => {
            const response = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/roles/${id}`, {
                method: "DELETE",
                headers: {
                    accept: "application/json",
                },
            });

            if (!response.ok) {
                const error = await response.json();
                throw error;
            }

            if (response.status === 204) {
                return true;
            }

            return response.json();
        },
        onSuccess: () => {
            onOpenChange(false);
            queryClient.invalidateQueries({ queryKey: ["manage-roles"] });
            toast.success("Role berhasil dihapus");
        },
        onError: (error: unknown) => {
            console.error(error);

            if (error instanceof Error) {
                toast.error(error.message ?? "Gagal menghapus role");
            }
        },
    });

    const handleDelete = () => {
        if (role) {
            deleteRole.mutate(role.id);
        }
    };

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Apakah anda yakin?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Aksi ini tidak dapat dibatalkan. Ini akan menghapus role{" "}
                        <span className="font-bold">{role?.display_name} ({role?.name})</span>{" "}
                        secara permanen dari server.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleteRole.isPending} onClick={() => onOpenChange(false)}>
                        Batal
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={(e) => {
                            e.preventDefault();
                            handleDelete();
                        }}
                        disabled={deleteRole.isPending}
                        className={buttonVariants({ variant: "destructive" })}
                    >
                        {deleteRole.isPending && <Loader2 className="animate-spin mr-2" />}
                        Hapus
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
