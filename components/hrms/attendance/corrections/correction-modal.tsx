"use client";

import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Info } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { createAttendanceCorrection, fetchEmployees, fetchAttendanceCorrections } from "@/lib/api-hrms";

export function getCorrectionPeriodBounds(responseDeadline?: string) {
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const formatDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const maxDate = formatDate(today);

    // today - 7 days
    const todayMinus7 = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
    const todayMinus7Str = formatDate(todayMinus7);

    // Generate candidate periods around today (current year/month, -2 to +2 months)
    let earliestStart = formatDate(today);
    let deadlineStr = "";

    const candidates = [];
    for (let offset = -2; offset <= 2; offset++) {
        const periodEndDate = new Date(today.getFullYear(), today.getMonth() + offset, 25);
        const periodStartDate = new Date(periodEndDate.getFullYear(), periodEndDate.getMonth() - 1, 26);
        const deadlineDate = new Date(periodEndDate.getFullYear(), periodEndDate.getMonth(), 25 + 7);

        candidates.push({
            start: formatDate(periodStartDate),
            end: formatDate(periodEndDate),
            deadline: formatDate(deadlineDate),
        });
    }

    // Earliest period whose end date >= today - 7
    const validPeriods = candidates.filter((p) => p.end >= todayMinus7Str);
    if (validPeriods.length > 0) {
        earliestStart = validPeriods[0].start;
        const activePeriod = validPeriods.find((p) => p.start <= maxDate && p.end >= maxDate) || validPeriods[0];
        deadlineStr = responseDeadline || activePeriod.deadline;
    } else {
        earliestStart = formatDate(todayMinus7);
        deadlineStr = responseDeadline || maxDate;
    }

    return {
        minDate: earliestStart,
        maxDate,
        deadline: deadlineStr,
    };
}

export function CorrectionModal({ correctionDeadline }: { correctionDeadline?: string }) {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: employees, isLoading: isLoadingEmployees } = useQuery({ 
        queryKey: ["employees-list"], 
        queryFn: () => fetchEmployees() 
    });

    const { data: correctionsData } = useQuery({
        queryKey: ["corrections-list"],
        queryFn: () => fetchAttendanceCorrections(),
        staleTime: 60 * 1000,
    });

    const activeDeadline = correctionDeadline || (correctionsData as any)?.correction_deadline;
    const { minDate, maxDate, deadline } = useMemo(
        () => getCorrectionPeriodBounds(activeDeadline),
        [activeDeadline]
    );

    const [form, setForm] = useState({
        employee: "",
        from_date: new Date().toISOString().split("T")[0],
        status: "Present",
        custom_attendance_type: "WFO",
        reason: "",
        half_day: 0,
        docstatus: 0, // 0 = Draft/Menunggu
        new_check_in: "",
        new_check_out: "",
    });

    const mutation = useMutation({
        mutationFn: async () => {
            return await createAttendanceCorrection(form);
        },
        onSuccess: () => {
            toast.success(`Request kehadiran berhasil dikirim!`);
            queryClient.invalidateQueries({ queryKey: ["corrections-list"] });
            queryClient.invalidateQueries({ queryKey: ["attendance-list"] });
            setOpen(false);
        },
        onError: (error: Error) => {
            // Tampilkan pesan langsung dari backend (misal: "Tanggal ini tercatat cuti...", "sudah dikunci")
            toast.error(error.message);
        },
    });

    return (
        <Dialog open={open} onOpenChange={(val) => {
            setOpen(val);
            if (!val) {
                setForm({
                    employee: "",
                    from_date: new Date().toISOString().split("T")[0],
                    status: "Present",
                    custom_attendance_type: "WFO",
                    reason: "",
                    half_day: 0,
                    docstatus: 0,
                    new_check_in: "",
                    new_check_out: "",
                });
            }
        }}>
            <DialogTrigger asChild>
                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white h-9 gap-1.5 px-4 transition-colors">
                    <Plus className="h-4 w-4" />
                    Request Kehadiran
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Buat Request Kehadiran</DialogTitle>
                    <DialogDescription>
                        Buat permohonan koreksi kehadiran untuk periode aktif yang masih dalam jendela pengajuan.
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
                        <div className="flex items-center justify-between">
                            <Label>Tanggal <span className="text-red-500">*</span></Label>
                            <span className="text-[11px] text-muted-foreground">
                                Batas koreksi: <strong className="text-foreground">{deadline}</strong>
                            </span>
                        </div>
                        <Input 
                            type="date" 
                            value={form.from_date}
                            onChange={(e) => setForm({ ...form, from_date: e.target.value })}
                            min={minDate}
                            max={maxDate}
                        />
                        <div className="text-[11px] text-muted-foreground flex items-start gap-1.5 mt-1 bg-slate-50 dark:bg-zinc-900/60 p-2 rounded border border-slate-200/80 dark:border-zinc-800/80">
                            <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                            <span>
                                Rentang tanggal diperbolehkan: <strong>{minDate}</strong> s/d <strong>{maxDate}</strong> (periode aktif berakhir &ge; H-7). Koreksi tanggal di luar periode ini atau pada data yang telah di-submit/cuti akan ditolak oleh sistem.
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Status Kehadiran <span className="text-red-500">*</span></Label>
                            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Present">Present (Hadir)</SelectItem>
                                    <SelectItem value="Half Day">Half Day (Setengah Hari)</SelectItem>
                                    <SelectItem value="Absent">Absent (Tidak Hadir)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Tipe Kehadiran <span className="text-red-500">*</span></Label>
                            <Select value={form.custom_attendance_type} onValueChange={(v) => setForm({ ...form, custom_attendance_type: v })}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih Tipe" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WFO">WFO (Work From Office)</SelectItem>
                                    <SelectItem value="WFH">WFH (Work From Home)</SelectItem>
                                    <SelectItem value="WFA">WFA (Work From Anywhere)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Check-In Baru</Label>
                            <Input 
                                type="time"
                                value={form.new_check_in} 
                                onChange={(e) => setForm({ ...form, new_check_in: e.target.value })} 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Check-Out Baru</Label>
                            <Input 
                                type="time"
                                value={form.new_check_out} 
                                onChange={(e) => setForm({ ...form, new_check_out: e.target.value })} 
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Alasan Request <span className="text-red-500">*</span></Label>
                        <Textarea 
                            value={form.reason}
                            onChange={(e) => setForm({ ...form, reason: e.target.value })}
                            placeholder="Misal: Lupa klik check-in saat sampai kantor..."
                            rows={3}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Batal
                    </Button>
                    <Button 
                        type="button" 
                        onClick={() => mutation.mutate()} 
                        disabled={mutation.isPending || !form.employee || !form.from_date || !form.reason} 
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {mutation.isPending ? "Mengirim..." : "Kirim Pengajuan"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
