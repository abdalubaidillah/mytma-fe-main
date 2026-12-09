"use client";

import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Search, Info } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { createLeaveAllocation, fetchEmployees, fetchLeaveTypes } from "@/lib/api-hrms";
import { Combobox } from "@/components/ui/combobox";

export function LeaveAllocationModal() {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();
    const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
    const [searchEmployee, setSearchEmployee] = useState("");
    const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);

    const { data: employees } = useQuery({ queryKey: ["employees-list"], queryFn: () => fetchEmployees() });
    const { data: leaveTypes } = useQuery({ queryKey: ["leave-types"], queryFn: () => fetchLeaveTypes() });

    const [form, setForm] = useState({
        leave_type: "",
        from_date: new Date().toISOString().split("T")[0],
        to_date: new Date(new Date().getFullYear(), 11, 31).toISOString().split("T")[0], // End of year
        new_leaves_allocated: 0,
        carry_forward: 0,
        carry_forwarded_leaves_count: 0,
        carry_forward_expiry_date: "",
    });

    const filteredEmployees = useMemo(() => {
        if (!employees) return [];
        if (!searchEmployee.trim()) return employees;
        const q = searchEmployee.toLowerCase();
        return employees.filter(
            (emp) =>
                (emp.employee_name && emp.employee_name.toLowerCase().includes(q)) ||
                (emp.name && emp.name.toLowerCase().includes(q))
        );
    }, [employees, searchEmployee]);

    const toggleEmployee = (empId: string) => {
        setSelectedEmployees((prev) =>
            prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
        );
    };

    const isAllFilteredSelected =
        filteredEmployees.length > 0 &&
        filteredEmployees.every((emp) => selectedEmployees.includes(emp.name));

    const mutation = useMutation({
        mutationFn: async () => {
            if (selectedEmployees.length === 0) {
                throw new Error("Pilih setidaknya satu karyawan");
            }
            const results: { success: boolean; empId: string; res?: any; error?: string }[] = [];
            for (let i = 0; i < selectedEmployees.length; i++) {
                const empId = selectedEmployees[i];
                setProgress({ current: i + 1, total: selectedEmployees.length });
                try {
                    const res = await createLeaveAllocation({
                        employee_id: empId,
                        leave_type: form.leave_type,
                        from_date: form.from_date,
                        to_date: form.to_date,
                        new_leaves_allocated: Number(form.new_leaves_allocated),
                        carry_forward: form.carry_forward ? 1 : 0,
                    });
                    results.push({ success: true, empId, res });
                } catch (err: any) {
                    results.push({ success: false, empId, error: err.message });
                }
            }
            const successful = results.filter((r) => r.success).length;
            const failed = results.filter((r) => !r.success).length;
            if (successful === 0 && failed > 0) {
                const firstErr = results.find((r) => !r.success)?.error;
                throw new Error(firstErr || "Gagal membuat alokasi cuti");
            }
            return { successful, failed, total: selectedEmployees.length, results };
        },
        onSuccess: (data: any) => {
            if (data.total === 1) {
                const singleRes = data.results?.[0]?.res;
                const carryCount = singleRes?.unused_leaves ?? 0;
                const carryNote = carryCount > 0 ? ` (Sisa periode sebelumnya: ${carryCount} hari)` : "";
                toast.success(`Alokasi cuti berhasil dibuat!${carryNote}`);
            } else if (data.failed > 0) {
                toast.success(`Alokasi cuti berhasil dibuat untuk ${data.successful} karyawan (${data.failed} dilewati/sudah memiliki alokasi)`);
            } else {
                toast.success(`Alokasi cuti berhasil dibuat untuk seluruh ${data.successful} karyawan terpilih!`);
            }
            queryClient.invalidateQueries({ queryKey: ["leave-allocations-list"] });
            setOpen(false);
            setProgress(null);
            setSelectedEmployees([]);
            setSearchEmployee("");
        },
        onError: (error: Error) => {
            toast.error(error.message || "Gagal membuat alokasi cuti");
            setProgress(null);
        },
    });

    return (
        <Dialog open={open} onOpenChange={(val) => {
            setOpen(val);
            if (!val) {
                setProgress(null);
                setSelectedEmployees([]);
                setSearchEmployee("");
                setForm({
                    leave_type: "",
                    from_date: new Date().toISOString().split("T")[0],
                    to_date: new Date(new Date().getFullYear(), 11, 31).toISOString().split("T")[0],
                    new_leaves_allocated: 0,
                    carry_forward: 0,
                    carry_forwarded_leaves_count: 0,
                    carry_forward_expiry_date: "",
                });
            }
        }}>
            <DialogTrigger asChild>
                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white h-9 gap-1.5 px-4 transition-colors">
                    <Plus className="h-4 w-4" />
                    Alokasi Baru
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Buat Alokasi Cuti Baru</DialogTitle>
                    <DialogDescription>
                        Berikan kuota cuti tahunan atau khusus kepada karyawan yang dipilih.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    {/* Employee multi-select box with checkbox on side */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Karyawan <span className="text-red-500">*</span></Label>
                            <span className="text-xs text-muted-foreground font-medium">
                                {selectedEmployees.length} dari {employees?.length || 0} dipilih
                            </span>
                        </div>

                        <div className="rounded-lg border border-slate-200 dark:border-zinc-800 overflow-hidden bg-card shadow-xs">
                            {/* Search & Select All Header */}
                            <div className="p-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 flex items-center justify-between gap-2">
                                <div className="relative flex-1">
                                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                    <Input
                                        placeholder="Cari nama atau ID karyawan..."
                                        value={searchEmployee}
                                        onChange={(e) => setSearchEmployee(e.target.value)}
                                        className="h-8 pl-8 text-xs bg-white dark:bg-zinc-950 border-input"
                                    />
                                </div>
                                <div className="flex items-center gap-1.5 pl-1 shrink-0">
                                    <Checkbox
                                        id="select-all-employees"
                                        checked={isAllFilteredSelected}
                                        onCheckedChange={(checked) => {
                                            if (checked) {
                                                const newIds = new Set([...selectedEmployees, ...filteredEmployees.map((e) => e.name)]);
                                                setSelectedEmployees(Array.from(newIds));
                                            } else {
                                                const filteredIds = new Set(filteredEmployees.map((e) => e.name));
                                                setSelectedEmployees(selectedEmployees.filter((id) => !filteredIds.has(id)));
                                            }
                                        }}
                                    />
                                    <Label htmlFor="select-all-employees" className="text-xs cursor-pointer font-medium select-none">
                                        Pilih Semua
                                    </Label>
                                </div>
                            </div>

                            {/* Scrollable list */}
                            <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/60 p-1">
                                {filteredEmployees.length === 0 ? (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        Tidak ada karyawan ditemukan
                                    </div>
                                ) : (
                                    filteredEmployees.map((emp) => {
                                        const isSelected = selectedEmployees.includes(emp.name);
                                        return (
                                            <div
                                                key={emp.name}
                                                onClick={() => toggleEmployee(emp.name)}
                                                className={cn(
                                                    "flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors text-xs",
                                                    isSelected
                                                        ? "bg-slate-100/90 dark:bg-zinc-800/70"
                                                        : "hover:bg-slate-50 dark:hover:bg-zinc-900/50"
                                                )}
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                    <Checkbox
                                                        checked={isSelected}
                                                        onCheckedChange={() => toggleEmployee(emp.name)}
                                                        onClick={(e) => e.stopPropagation()}
                                                    />
                                                    <div className="truncate">
                                                        <div className="font-medium text-foreground truncate">
                                                            {emp.employee_name || emp.name}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {emp.name}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Tipe Cuti <span className="text-red-500">*</span></Label>
                        <Combobox
                            value={form.leave_type}
                            onChange={(v) => {
                                const val = (v as string) || "";
                                const selected = leaveTypes?.find(
                                    (lt) => lt.name === val || lt.leave_type_name === val
                                );
                                setForm((prev) => ({
                                    ...prev,
                                    leave_type: val,
                                    new_leaves_allocated:
                                        selected?.max_leaves_allowed != null
                                            ? Number(selected.max_leaves_allowed)
                                            : 0,
                                }));
                            }}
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
                        <Label>Jumlah Alokasi (Hari) <span className="text-red-500">*</span></Label>
                        <Input 
                            type="number"
                            min="0"
                            step="1"
                            value={form.new_leaves_allocated} 
                            onKeyDown={(e) => {
                                if (e.key === "." || e.key === ",") {
                                    e.preventDefault();
                                }
                            }}
                            onChange={(e) => {
                                const clean = e.target.value.replace(/[,.]/g, "");
                                setForm({ ...form, new_leaves_allocated: clean === "" ? 0 : parseInt(clean, 10) });
                            }}
                        />
                        <p className="text-xs text-muted-foreground">
                            Jumlah alokasi awal terisi otomatis dari tipe cuti dan dapat disesuaikan.
                        </p>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5 pr-2">
                            <Label htmlFor="create-carry-forward" className="text-sm font-medium cursor-pointer">
                                Sisa Periode Sebelumnya
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Kuota alokasi merupakan cuti bawaan periode sebelumnya.
                            </p>
                        </div>
                        <Switch
                            id="create-carry-forward"
                            checked={form.carry_forward === 1}
                            onCheckedChange={(checked) => setForm({ ...form, carry_forward: checked ? 1 : 0 })}
                        />
                    </div>

                    {form.carry_forward === 1 && (
                        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 space-y-1 animate-in fade-in-50 duration-200">
                            <p className="font-semibold flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
                                <Info className="h-4 w-4 text-amber-600 shrink-0" />
                                Mekanisme Sisa Periode Sebelumnya
                            </p>
                            <p>
                                Sisa cuti periode sebelumnya dihitung otomatis oleh sistem dari sisa saldo periode sebelumnya. Batas kuota maksimal dan masa berlaku diatur pada master <strong>Tipe Cuti</strong>.
                            </p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={mutation.isPending}>
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={() => mutation.mutate()}
                        disabled={mutation.isPending || selectedEmployees.length === 0 || !form.leave_type}
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {mutation.isPending ? (
                            progress ? `Menyimpan (${progress.current}/${progress.total})...` : "Menyimpan..."
                        ) : selectedEmployees.length === 0 ? (
                            "Pilih Karyawan"
                        ) : selectedEmployees.length === 1 ? (
                            "Simpan Alokasi (1 Karyawan)"
                        ) : selectedEmployees.length === (employees?.length || 0) ? (
                            `Simpan Semua Karyawan (${selectedEmployees.length})`
                        ) : (
                            `Simpan Alokasi (${selectedEmployees.length} Karyawan)`
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
