"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { deleteLeaveAllocation } from "@/lib/api-hrms";
import { Loader2 } from "lucide-react";

export function DeleteAllocationModal({
    allocation,
    open,
    onOpenChange,
}: {
    allocation: any;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: async () => {
            return await deleteLeaveAllocation(allocation.name);
        },
        onSuccess: (res) => {
            toast.success(res?.message || "Alokasi cuti berhasil dibatalkan dan dihapus dari daftar");
            queryClient.invalidateQueries({ queryKey: ["leave-allocations-list"] });
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Gagal menghapus alokasi cuti.");
        },
    });

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Apakah Anda yakin?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Anda akan menghapus alokasi cuti untuk <strong>{allocation?.employee_name}</strong> ({allocation?.leave_type}).
                        Alokasi ini akan dibatalkan dan dihapus dari daftar aktif. Catatan: Alokasi yang sudah terpakai oleh cuti yang disetujui tidak dapat dihapus.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={mutation.isPending}>Batal</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={(e) => {
                            e.preventDefault();
                            mutation.mutate();
                        }}
                        disabled={mutation.isPending}
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {mutation.isPending ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Menghapus...
                            </>
                        ) : (
                            "Hapus"
                        )}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
