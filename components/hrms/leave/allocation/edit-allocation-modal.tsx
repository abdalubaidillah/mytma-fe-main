"use client";

import { useState, useEffect, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, AlertCircle } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { updateLeaveAllocation, UpdateLeaveAllocationPayload } from "@/lib/api-hrms";

export function EditAllocationModal({
    allocation,
    open,
    onOpenChange,
}: {
    allocation: any;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const queryClient = useQueryClient();

    const [newLeavesAllocated, setNewLeavesAllocated] = useState<number>(0);
    const [fromDate, setFromDate] = useState<string>("");
    const [toDate, setToDate] = useState<string>("");
    const [carryForward, setCarryForward] = useState<number>(0);
    const [remarks, setRemarks] = useState<string>("");

    const initialCarryForward = useMemo(() => {
        return (allocation?.is_carry_forward === 1 || allocation?.carry_forward === 1) ? 1 : 0;
    }, [allocation]);

    useEffect(() => {
        if (allocation && open) {
            const raw = allocation.new_leaves_allocated ?? 0;
            setNewLeavesAllocated(Math.floor(Number(raw)));
            setFromDate(allocation.from_date || "");
            setToDate(allocation.to_date || "");
            setCarryForward(initialCarryForward);
            setRemarks("");
        }
    }, [allocation, open, initialCarryForward]);

    const isDateOrCarryForwardChanged = useMemo(() => {
        if (!allocation) return false;
        return (
            fromDate !== (allocation.from_date || "") ||
            toDate !== (allocation.to_date || "") ||
            carryForward !== initialCarryForward
        );
    }, [allocation, fromDate, toDate, carryForward, initialCarryForward]);

    const hasChanges = useMemo(() => {
        if (!allocation) return false;
        const daysChanged = Number(newLeavesAllocated) !== Number(allocation.new_leaves_allocated ?? 0);
        const remarksEntered = remarks.trim().length > 0;
        return daysChanged || isDateOrCarryForwardChanged || remarksEntered;
    }, [allocation, newLeavesAllocated, isDateOrCarryForwardChanged, remarks]);

    const mutation = useMutation({
        mutationFn: async () => {
            if (!allocation?.name) throw new Error("ID Alokasi tidak ditemukan");

            const payload: UpdateLeaveAllocationPayload = {
                name: allocation.name,
            };

            // Kirim HANYA field yang berubah sesuai instruksi backend
            if (Number(newLeavesAllocated) !== Number(allocation.new_leaves_allocated ?? 0)) {
                payload.new_leaves_allocated = Number(newLeavesAllocated);
            }
            if (fromDate !== (allocation.from_date || "")) {
                payload.from_date = fromDate;
            }
            if (toDate !== (allocation.to_date || "")) {
                payload.to_date = toDate;
            }
            if (carryForward !== initialCarryForward) {
                payload.carry_forward = carryForward;
            }
            if (remarks.trim()) {
                payload.remarks = remarks.trim();
            }

            return await updateLeaveAllocation(payload);
        },
        onSuccess: (res) => {
            const newId = res?.data?.name;
            const replacedId = res?.data?.replaced;
            if (replacedId && newId) {
                toast.success(`Alokasi cuti berhasil diperbarui (ID baru: ${newId})`);
            } else {
                toast.success(res?.message || "Alokasi cuti berhasil diperbarui!");
            }
            queryClient.invalidateQueries({ queryKey: ["leave-allocations-list"] });
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Gagal memperbarui alokasi cuti");
        },
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>Edit Alokasi Cuti</DialogTitle>
                    <DialogDescription>
                        Perbarui detail alokasi cuti untuk karyawan.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-3 space-y-4 text-sm">
                    {/* Info Ringkasan Karyawan & Tipe Cuti (Readonly) */}
                    <div className="bg-slate-50 dark:bg-zinc-900/50 p-3 rounded-lg border border-slate-200 dark:border-zinc-800 space-y-1.5">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900 dark:text-zinc-100">
                                {allocation?.employee_name}
                            </span>
                            <Badge variant="outline" className="text-xs">
                                {allocation?.employee}
                            </Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
                            <span>Tipe Cuti: <strong className="text-slate-700 dark:text-zinc-200">{allocation?.leave_type}</strong></span>
                            <span className="font-mono">{allocation?.name}</span>
                        </div>
                    </div>

                    {/* Notice jika periode atau carry forward berubah */}
                    {isDateOrCarryForwardChanged && (
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 text-xs">
                            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                                Mengubah periode atau status Sisa Periode Sebelumnya akan membatalkan dokumen alokasi ini dan membuat alokasi baru secara otomatis.
                            </span>
                        </div>
                    )}

                    {/* Jumlah Alokasi */}
                    <div className="space-y-1.5">
                        <Label htmlFor="new-leaves-allocated">Jumlah Hari Alokasi <span className="text-red-500">*</span></Label>
                        <Input
                            id="new-leaves-allocated"
                            type="number"
                            min="0"
                            step="1"
                            value={newLeavesAllocated}
                            onKeyDown={(e) => {
                                if (e.key === "." || e.key === ",") {
                                    e.preventDefault();
                                }
                            }}
                            onChange={(e) => {
                                const clean = e.target.value.replace(/[,.]/g, "");
                                setNewLeavesAllocated(clean === "" ? 0 : parseInt(clean, 10));
                            }}
                            placeholder="Contoh: 12"
                        />
                        <p className="text-xs text-muted-foreground">
                            Jumlah total kuota hari cuti yang dialokasikan untuk periode ini.
                        </p>
                    </div>

                    {/* Periode Tanggal */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="from-date">Dari Tanggal <span className="text-red-500">*</span></Label>
                            <Input
                                id="from-date"
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="to-date">Sampai Tanggal <span className="text-red-500">*</span></Label>
                            <Input
                                id="to-date"
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Carry Forward Switch */}
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-zinc-800 p-3 bg-slate-50/50 dark:bg-zinc-900/30">
                        <div className="space-y-0.5 pr-2">
                            <Label htmlFor="edit-carry-forward" className="text-sm font-medium cursor-pointer">
                                Sisa Periode Sebelumnya
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Tandai jika kuota merupakan sisa cuti periode sebelumnya.
                            </p>
                        </div>
                        <Switch
                            id="edit-carry-forward"
                            checked={carryForward === 1}
                            onCheckedChange={(checked) => setCarryForward(checked ? 1 : 0)}
                        />
                    </div>

                    {/* Remarks (Opsional) */}
                    <div className="space-y-1.5">
                        <Label htmlFor="remarks">Keterangan / Remarks</Label>
                        <Textarea
                            id="remarks"
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            placeholder="Catatan perubahan (opsional)..."
                            rows={2}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={mutation.isPending}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={() => mutation.mutate()}
                        disabled={mutation.isPending || !hasChanges}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        {mutation.isPending ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Menyimpan...
                            </>
                        ) : (
                            "Simpan Perubahan"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
