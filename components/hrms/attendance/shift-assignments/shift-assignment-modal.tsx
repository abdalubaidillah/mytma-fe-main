"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createShiftAssignment, fetchEmployees, fetchShifts } from "@/lib/api-hrms";

export function ShiftAssignmentModal() {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: employees } = useQuery({ queryKey: ["employees-list"], queryFn: () => fetchEmployees() });
    const { data: shifts } = useQuery({ queryKey: ["shifts-list"], queryFn: () => fetchShifts() });

    const [form, setForm] = useState({
        employee: "",
        shift_type: "",
        start_date: new Date().toISOString().split("T")[0],
        end_date: "",
        status: "Active",
    });

    const mutation = useMutation({
        mutationFn: async () => {
            const payload: any = { 
                employee_id: form.employee,
                shift_type: form.shift_type,
                start_date: form.start_date,
            };
            if (form.end_date) payload.end_date = form.end_date;
            return await createShiftAssignment(payload);
        },
        onSuccess: () => {
            toast.success(`Penugasan Shift berhasil dibuat!`);
            queryClient.invalidateQueries({ queryKey: ["shift-assignments-list"] });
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
                    employee: "",
                    shift_type: "",
                    start_date: new Date().toISOString().split("T")[0],
                    end_date: "",
                    status: "Active",
                });
            }
        }}>
            <DialogTrigger asChild>
                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white h-9 gap-1.5 px-4 transition-colors">
                    <Plus className="h-4 w-4" />
                    Penugasan Baru
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle>Buat Penugasan Shift</DialogTitle>
                    <DialogDescription>
                        Tugaskan shift ke karyawan untuk periode waktu tertentu.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Karyawan <span className="text-red-500">*</span></Label>
                        <Select value={form.employee} onValueChange={(v) => setForm({ ...form, employee: v })}>
                            <SelectTrigger><SelectValue placeholder="Pilih Karyawan" /></SelectTrigger>
                            <SelectContent>
                                {employees?.map((emp) => (
                                    <SelectItem key={emp.name} value={emp.name}>
                                        {emp.employee_name} ({emp.name})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Shift <span className="text-red-500">*</span></Label>
                        <Select value={form.shift_type} onValueChange={(v) => setForm({ ...form, shift_type: v })}>
                            <SelectTrigger><SelectValue placeholder="Pilih Shift" /></SelectTrigger>
                            <SelectContent>
                                {shifts?.map((shift) => (
                                    <SelectItem key={shift.name} value={shift.name}>
                                        {shift.name} ({shift.start_time.substring(0,5)} - {shift.end_time.substring(0,5)})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Tanggal Mulai <span className="text-red-500">*</span></Label>
                            <Input 
                                type="date"
                                value={form.start_date} 
                                onChange={(e) => setForm({ ...form, start_date: e.target.value })} 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Tanggal Berakhir</Label>
                            <Input 
                                type="date"
                                value={form.end_date} 
                                onChange={(e) => setForm({ ...form, end_date: e.target.value })} 
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Status</Label>
                        <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                            <SelectTrigger><SelectValue placeholder="Pilih Status" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="Inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Batal
                    </Button>
                    <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.employee || !form.shift_type || !form.start_date} className="bg-red-600 hover:bg-red-700 text-white">
                        {mutation.isPending ? "Menyimpan..." : "Simpan Penugasan"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
