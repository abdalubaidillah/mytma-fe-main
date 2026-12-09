"use client";

import { useState, useEffect } from "react";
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
import { createEmployeeCheckin, fetchEmployees, fetchShiftLocations } from "@/lib/api-hrms";

export function CheckinModal() {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: employees, isLoading: isLoadingEmployees } = useQuery({ 
        queryKey: ["employees-list"], 
        queryFn: () => fetchEmployees() 
    });

    const { data: locations, isLoading: isLoadingLocations } = useQuery({ 
        queryKey: ["shift-locations"], 
        queryFn: () => fetchShiftLocations() 
    });

    const [form, setForm] = useState({
        employee: "",
        time: "",
        log_type: "IN",
        work_arrangement: "WFO",
        // shift location could be added to custom fields if necessary
    });

    useEffect(() => {
        if (open) {
            const now = new Date();
            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
            setForm(prev => ({ ...prev, time: now.toISOString().slice(0, 19) }));
        }
    }, [open]);

    const mutation = useMutation({
        mutationFn: async () => {
            return await createEmployeeCheckin(form);
        },
        onSuccess: () => {
            toast.success(`Log check-in berhasil ditambahkan!`);
            queryClient.invalidateQueries({ queryKey: ["employee-checkins"] });
            setOpen(false);
        },
        onError: (error: Error) => {
            toast.error(`Gagal: ${error.message}`);
        },
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white h-9 gap-1.5 px-4 transition-colors">
                    <Plus className="h-4 w-4" />
                    Tambah Log
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle>Tambah Log Manual</DialogTitle>
                    <DialogDescription>
                        Masukkan data check-in atau check-out secara manual.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Karyawan <span className="text-red-500">*</span></Label>
                        <Select value={form.employee} onValueChange={(v) => setForm({ ...form, employee: v })}>
                            <SelectTrigger>
                                <SelectValue placeholder={isLoadingEmployees ? "Memuat Karyawan..." : "Pilih Karyawan"} />
                            </SelectTrigger>
                            <SelectContent>
                                {employees?.map((emp) => (
                                    <SelectItem key={emp.name || emp.id} value={emp.name || emp.id}>
                                        {emp.employee_name || emp.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Waktu (Timestamp) <span className="text-red-500">*</span></Label>
                        <Input 
                            type="datetime-local" 
                            step="1"
                            value={form.time}
                            onChange={(e) => setForm({ ...form, time: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Tipe Log <span className="text-red-500">*</span></Label>
                            <Select value={form.log_type} onValueChange={(v) => setForm({ ...form, log_type: v })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="IN">Check In (Masuk)</SelectItem>
                                    <SelectItem value="OUT">Check Out (Keluar)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Pengaturan Kerja</Label>
                            <Select value={form.work_arrangement} onValueChange={(v) => setForm({ ...form, work_arrangement: v })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WFO">WFO (Work From Office)</SelectItem>
                                    <SelectItem value="WFA">WFA (Work From Anywhere)</SelectItem>
                                    <SelectItem value="WFH">WFH (Work From Home)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Batal
                    </Button>
                    <Button 
                        type="button" 
                        onClick={() => mutation.mutate()} 
                        disabled={mutation.isPending || !form.employee || !form.time} 
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {mutation.isPending ? "Menyimpan..." : "Simpan Log"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
