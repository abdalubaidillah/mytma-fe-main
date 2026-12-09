"use client";

import { Menu } from "@/app/(protected)/admin/manage-menus/page";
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
import { buttonVariants } from "@/components/ui/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface DeleteMenuModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    menu: Menu | null;
}

export default function DeleteMenuModal({
    open,
    onOpenChange,
    menu,
}: DeleteMenuModalProps) {
    const queryClient = useQueryClient();

    const deleteMenu = useMutation({
        mutationKey: ["delete-menu", menu?.id],
        mutationFn: async () => {
            if (!menu) return;

            const response = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/menus/${menu.id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const error = await response.json();
                throw error;
            }

            return response.json();
        },
        onSuccess: () => {
            toast.success("Menu berhasil dihapus");
            queryClient.invalidateQueries({ queryKey: ["manage-menus"] });
            onOpenChange(false);
        },
        onError: (error: unknown) => {
            if (error instanceof Error) {
                toast.error(error?.message ?? "Gagal menghapus menu");
            }
        },
    });

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Apakah anda yakin?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Anda akan menghapus menu <span className="font-bold">{menu?.title}</span>.
                        Tindakan ini tidak dapat dibatalkan.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleteMenu.isPending}>Batal</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={(e) => {
                            e.preventDefault();
                            deleteMenu.mutate();
                        }}
                        disabled={deleteMenu.isPending}
                        className={buttonVariants({ variant: "destructive" })}
                    >
                        {deleteMenu.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Hapus
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
