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
import { createLeaveApplication, fetchEmployees, fetchLeaveTypes } from "@/lib/api-hrms";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";

export function LeaveApplicationModal() {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: employees } = useQuery({ queryKey: ["employees-list"], queryFn: () => fetchEmployees() });
    const { data: leaveTypes } = useQuery({ queryKey: ["leave-types"], queryFn: () => fetchLeaveTypes() });

    const [form, setForm] = useState({
        employee: "",
        leave_type: "",
        from_date: new Date().toISOString().split("T")[0],
        to_date: new Date().toISOString().split("T")[0],
        description: "",
        status: "Open", // Menunggu Persetujuan in frappe is 'Open'
    });

    const mutation = useMutation({
        mutationFn: async () => {
            return await createLeaveApplication(form);
        },
        onSuccess: () => {
            toast.success(`Pengajuan cuti berhasil dibuat!`);
            setForm({
                employee: "",
                leave_type: "",
                from_date: new Date().toISOString().split("T")[0],
                to_date: new Date().toISOString().split("T")[0],
                description: "",
                status: "Open",
            });
            queryClient.invalidateQueries({ queryKey: ["leave-applications-list"] });
            queryClient.invalidateQueries({ queryKey: ["leave-stats"] });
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
                    leave_type: "",
                    from_date: new Date().toISOString().split("T")[0],
                    to_date: new Date().toISOString().split("T")[0],
                    description: "",
                    status: "Open",
                });
            }
        }}>
            <DialogTrigger asChild>
                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white h-9 gap-1.5 px-4 transition-colors">
                    <Plus className="h-4 w-4" />
                    Pengajuan Baru
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Buat Pengajuan Cuti</DialogTitle>
                    <DialogDescription>
                        Buat pengajuan cuti secara manual untuk karyawan.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Karyawan <span className="text-red-500">*</span></Label>
                        <Combobox
                            value={form.employee}
                            onChange={(v) => setForm({ ...form, employee: v as string })}
                            placeholder="Pilih Karyawan"
                            options={employees?.map((emp) => ({
                                label: `${emp.employee_name} (${emp.name})`,
                                value: emp.name,
                            })) || []}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Tipe Cuti <span className="text-red-500">*</span></Label>
                        <Combobox
                            value={form.leave_type}
                            onChange={(v) => setForm({ ...form, leave_type: v as string })}
                            placeholder="Pilih Tipe Cuti"
                            options={leaveTypes?.map((lt) => ({
                                label: lt.name,
                                value: lt.name,
                            })) || []}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Dari Tanggal <span className="text-red-500">*</span></Label>
                            <Input
                                type="date"
                                value={form.from_date}
                                onChange={(e) => setForm({ ...form, from_date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Sampai Tanggal <span className="text-red-500">*</span></Label>
                            <Input
                                type="date"
                                value={form.to_date}
                                onChange={(e) => setForm({ ...form, to_date: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Keterangan / Alasan</Label>
                        <Textarea
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Alasan cuti..."
                            rows={3}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Batal
                    </Button>
                    <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.employee || !form.leave_type || !form.from_date} className="bg-red-600 hover:bg-red-700 text-white">
                        {mutation.isPending ? "Menyimpan..." : "Simpan Pengajuan"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
