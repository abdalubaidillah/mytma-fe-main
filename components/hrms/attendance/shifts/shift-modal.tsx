"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { createShift, updateShift } from "@/lib/api-hrms";

export function ShiftModal({ shift }: { shift?: any }) {
    const isEdit = !!shift;
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();

    const [form, setForm] = useState({
        shift_name: shift?.name || "",
        start_time: shift?.start_time || "08:00:00",
        end_time: shift?.end_time || "17:00:00",
        late_entry_grace_period: shift?.late_entry_grace_period || 0,
    });

    const mutation = useMutation({
        mutationFn: async () => {
            if (isEdit) {
                const payload = { ...form };
                delete (payload as any).shift_name; 
                return await updateShift(shift.name, payload);
            } else {
                return await createShift(form);
            }
        },
        onSuccess: () => {
            toast.success(`Shift berhasil ${isEdit ? "diubah" : "ditambahkan"}!`);
            queryClient.invalidateQueries({ queryKey: ["shifts-list"] });
            setOpen(false);
        },
        onError: (error: Error) => {
            toast.error(`Gagal: ${error.message}`);
        },
    });

    return (
        <Dialog open={open} onOpenChange={(val) => {
            setOpen(val);
            if (!val) {
                setForm({
                    shift_name: shift?.name || "",
                    start_time: shift?.start_time || "08:00:00",
                    end_time: shift?.end_time || "17:00:00",
                    late_entry_grace_period: shift?.late_entry_grace_period || 0,
                });
            }
        }}>
            <DialogTrigger asChild>
                {isEdit ? (
                    <Pencil className="h-4 w-4 cursor-pointer hover:text-blue-600 transition-colors" />
                ) : (
                    <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white h-9 gap-1.5 px-4 transition-colors">
                        <Plus className="h-4 w-4" />
                        Tambah Shift
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Edit Shift" : "Tambah Shift Baru"}</DialogTitle>
                    <DialogDescription>
                        Atur jadwal kerja dan toleransi keterlambatan untuk shift ini.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Nama Shift <span className="text-red-500">*</span></Label>
                        <Input 
                            value={form.shift_name} 
                            onChange={(e) => setForm({ ...form, shift_name: e.target.value })} 
                            placeholder="Cth: Shift Reguler" 
                            disabled={isEdit} 
                        />
                        {isEdit && <span className="text-xs text-muted-foreground">Nama shift tidak dapat diubah (Primary Key).</span>}
                    </div>
                    <div className="space-y-2">
                        <Label>Jam Mulai <span className="text-red-500">*</span></Label>
                        <Input 
                            type="time"
                            step="1"
                            value={form.start_time} 
                            onChange={(e) => setForm({ ...form, start_time: e.target.value })} 
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Toleransi Terlambat (Grace Period) - Menit</Label>
                        <Input 
                            type="number"
                            value={form.late_entry_grace_period} 
                            onChange={(e) => setForm({ ...form, late_entry_grace_period: Number(e.target.value) })} 
                            placeholder="Cth: 15" 
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Batal
                    </Button>
                    <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.shift_name} className="bg-red-600 hover:bg-red-700 text-white">
                        {mutation.isPending ? "Menyimpan..." : "Simpan"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
