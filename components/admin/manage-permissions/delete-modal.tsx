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
import { Permission } from "@/app/(protected)/admin/manage-permissions/page";
import { buttonVariants } from "@/components/ui/button";

interface DeletePermissionModalProps {
    permission: Permission | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function DeletePermissionModal({
    permission,
    open,
    onOpenChange,
}: DeletePermissionModalProps) {
    const queryClient = useQueryClient();

    const deletePermission = useMutation({
        mutationKey: ["delete-permission"],
        mutationFn: async (id: string) => {
            const response = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/permissions/${id}`, {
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
            queryClient.invalidateQueries({ queryKey: ["manage-permissions"] });
            toast.success("Permission berhasil dihapus");
        },
        onError: (error: unknown) => {
            if (error instanceof Error) {
                toast.error(error.message ?? "Gagal menghapus permission");
            }
        },
    });

    const handleDelete = () => {
        if (permission) {
            deletePermission.mutate(permission.id);
        }
    };

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Apakah anda yakin?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Aksi ini tidak dapat dibatalkan. Ini akan menghapus permission{" "}
                        <span className="font-bold">{permission?.display_name} ({permission?.name})</span>{" "}
                        secara permanen dari server.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deletePermission.isPending} onClick={() => onOpenChange(false)}>
                        Batal
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={(e) => {
                            e.preventDefault();
                            handleDelete();
                        }}
                        disabled={deletePermission.isPending}
                        className={buttonVariants({ variant: "destructive" })}
                    >
                        {deletePermission.isPending && <Loader2 className="animate-spin mr-2" />}
                        Hapus
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
