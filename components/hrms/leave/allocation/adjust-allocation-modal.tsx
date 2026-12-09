"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adjustLeaveAllocation } from "@/lib/api-hrms";
import { Textarea } from "@/components/ui/textarea";

export function AdjustAllocationModal({
    allocation,
    open,
    onOpenChange,
}: {
    allocation: any;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const queryClient = useQueryClient();
    const currentTotal = allocation?.total_leaves_allocated ?? allocation?.new_leaves_allocated ?? 0;
    
    const [newTotal, setNewTotal] = useState<number>(0);
    const [category, setCategory] = useState<"Manual Adjustment" | "Additional Allocation" | "Deduction" | "Carry Forward">("Manual Adjustment");
    const [remarks, setRemarks] = useState("");

    useEffect(() => {
        if (allocation) {
            setNewTotal(currentTotal);
        }
    }, [allocation, currentTotal]);

    const mutation = useMutation({
        mutationFn: async () => {
            const calculatedDelta = newTotal - currentTotal;
            return await adjustLeaveAllocation({
                name: allocation.name,
                delta: calculatedDelta,
                category: category,
                remarks: remarks,
            });
        },
        onSuccess: () => {
            toast.success(`Alokasi cuti berhasil disesuaikan!`);
            queryClient.invalidateQueries({ queryKey: ["leave-allocations-list"] });
            onOpenChange(false);
            setRemarks("");
        },
        onError: (error: Error) => {
            toast.error(`Gagal menyesuaikan alokasi: ${error.message}`);
        },
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle>Penyesuaian Alokasi Cuti</DialogTitle>
                    <DialogDescription>
                        Ubah total hari cuti untuk <strong>{allocation?.employee_name}</strong> ({allocation?.leave_type}). Saat ini memiliki {currentTotal} hari.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Total Hari Cuti <span className="text-red-500">*</span></Label>
                        <Input
                            type="number"
                            value={newTotal}
                            onChange={(e) => setNewTotal(Number(e.target.value))}
                            placeholder="Masukkan total hari yang baru"
                        />
                        <p className="text-xs text-muted-foreground">
                            Ubah angka ini menjadi jumlah total hari yang seharusnya. (Contoh: jika ingin menambah 3 hari dari {currentTotal}, ubah menjadi {currentTotal + 3}).
                        </p>
                    </div>
                    <div className="space-y-2">
                        <Label>Kategori <span className="text-red-500">*</span></Label>
                        <Select value={category} onValueChange={(v: any) => setCategory(v)}>
                            <SelectTrigger><SelectValue placeholder="Pilih Kategori" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Manual Adjustment">Penyesuaian Manual</SelectItem>
                                <SelectItem value="Additional Allocation">Alokasi Tambahan</SelectItem>
                                <SelectItem value="Deduction">Pengurangan</SelectItem>
                                <SelectItem value="Carry Forward">Sisa Periode Sebelumnya</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Keterangan</Label>
                        <Textarea
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            placeholder="Alasan penyesuaian..."
                            rows={3}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={() => mutation.mutate()}
                        disabled={mutation.isPending || newTotal === currentTotal}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        {mutation.isPending ? "Menyimpan..." : "Simpan Penyesuaian"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
