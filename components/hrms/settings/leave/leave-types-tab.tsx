"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Trash2, ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { fetchLeaveTypes, createLeaveType, updateLeaveType, deleteLeaveType, activateLeaveType, LeaveType } from "@/lib/api-hrms";
import { Badge } from "@/components/ui/badge";

interface LeaveTypeFormData {
    name: string;
    leave_type_name: string;
    disabled: boolean;
    approval_hierarchy: string;
    max_leaves_allowed: number;
    applicable_after: number;
    max_continuous_days_allowed: number;
    is_carry_forward: boolean;
    maximum_carry_forwarded_leaves: number;
    expire_carry_forwarded_leaves_after_days: number;
    is_lwp: boolean;
    is_ppl: boolean;
    fraction_of_daily_salary_per_leave: number;
    is_optional_leave: boolean;
    allow_negative: boolean;
    allow_over_allocation: boolean;
    include_holiday: boolean;
    is_compensatory: boolean;
    allow_encashment: boolean;
    max_encashable_leaves: number;
    non_encashable_leaves: number;
    earning_component: string;
    is_earned_leave: boolean;
    earned_leave_frequency: string;
    allocate_on_day: string;
    rounding: string;
}

const initialFormData: LeaveTypeFormData = {
    name: "",
    leave_type_name: "",
    disabled: false,
    approval_hierarchy: "HR Only",
    max_leaves_allowed: 0,
    applicable_after: 0,
    max_continuous_days_allowed: 0,
    is_carry_forward: false,
    maximum_carry_forwarded_leaves: 0,
    expire_carry_forwarded_leaves_after_days: 0,
    is_lwp: false,
    is_ppl: false,
    fraction_of_daily_salary_per_leave: 0.5,
    is_optional_leave: false,
    allow_negative: false,
    allow_over_allocation: false,
    include_holiday: false,
    is_compensatory: false,
    allow_encashment: false,
    max_encashable_leaves: 0,
    non_encashable_leaves: 0,
    earning_component: "",
    is_earned_leave: false,
    earned_leave_frequency: "Monthly",
    allocate_on_day: "Last Day",
    rounding: "0.5",
};

export function LeaveTypesTab() {
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingType, setEditingType] = useState<LeaveType | null>(null);

    const [form, setForm] = useState<LeaveTypeFormData>(initialFormData);

    // Collapsible sections
    const [encashmentOpen, setEncashmentOpen] = useState(false);
    const [earnedLeaveOpen, setEarnedLeaveOpen] = useState(false);

    // Panggil types dengan include_disabled=1 di halaman pengaturan sesuai spesifikasi BE
    const { data: leaveTypes, isLoading } = useQuery({
        queryKey: ["leave-types", { include_disabled: 1 }],
        queryFn: () => fetchLeaveTypes({ include_disabled: 1 }),
    });

    const saveMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (editingType) {
                return await updateLeaveType(editingType.name, payload);
            }
            return await createLeaveType(payload);
        },
        onSuccess: () => {
            toast.success("Tipe cuti berhasil disimpan");
            queryClient.invalidateQueries({ queryKey: ["leave-types"] });
            setIsDialogOpen(false);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan tipe cuti");
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (name: string) => {
            return await deleteLeaveType(name);
        },
        onSuccess: () => {
            toast.success("Tipe cuti berhasil dinonaktifkan");
            queryClient.invalidateQueries({ queryKey: ["leave-types"] });
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan tipe cuti");
        },
    });

    const activateMutation = useMutation({
        mutationFn: async (name: string) => {
            return await activateLeaveType(name);
        },
        onSuccess: () => {
            toast.success("Tipe cuti berhasil diaktifkan kembali");
            queryClient.invalidateQueries({ queryKey: ["leave-types"] });
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal mengaktifkan tipe cuti");
        },
    });

    const openCreateDialog = () => {
        setEditingType(null);
        setForm(initialFormData);
        setEncashmentOpen(false);
        setEarnedLeaveOpen(false);
        setIsDialogOpen(true);
    };

    const openEditDialog = (type: any) => {
        setEditingType(type);
        const isCf = Boolean(type.is_carry_forward ?? 0);
        const isEnc = Boolean(type.allow_encashment ?? 0);
        const isEl = Boolean(type.is_earned_leave ?? 0);

        let hierarchy = type.approval_hierarchy || "HR Only";
        if (!["HR Only", "Direct Manager > HR", "Manager > Department Head > HR"].includes(hierarchy)) {
            hierarchy = "HR Only";
        }

        setForm({
            name: type.name || "",
            leave_type_name: type.leave_type_name || type.name || "",
            disabled: Boolean(type.disabled ?? type.is_disabled ?? 0),
            approval_hierarchy: hierarchy,
            max_leaves_allowed: Number(type.max_leaves_allowed) || 0,
            applicable_after: Number(type.applicable_after) || 0,
            max_continuous_days_allowed: Number(type.max_continuous_days_allowed) || 0,
            is_carry_forward: isCf,
            maximum_carry_forwarded_leaves: Number(type.maximum_carry_forwarded_leaves) || 0,
            expire_carry_forwarded_leaves_after_days: Number(type.expire_carry_forwarded_leaves_after_days ?? type.expire_carry_forwarded_leaves) || 0,
            is_lwp: Boolean(type.is_lwp ?? 0),
            is_ppl: Boolean(type.is_ppl ?? type.is_partially_paid ?? 0),
            fraction_of_daily_salary_per_leave: type.fraction_of_daily_salary_per_leave !== undefined && type.fraction_of_daily_salary_per_leave !== null ? Number(type.fraction_of_daily_salary_per_leave) : 0.5,
            is_optional_leave: Boolean(type.is_optional_leave ?? 0),
            allow_negative: Boolean(type.allow_negative ?? 0),
            allow_over_allocation: Boolean(type.allow_over_allocation ?? 0),
            include_holiday: Boolean(type.include_holiday ?? 0),
            is_compensatory: Boolean(type.is_compensatory ?? 0),
            allow_encashment: isEnc,
            max_encashable_leaves: Number(type.max_encashable_leaves) || 0,
            non_encashable_leaves: Number(type.non_encashable_leaves) || 0,
            earning_component: type.earning_component || "",
            is_earned_leave: isEl,
            earned_leave_frequency: type.earned_leave_frequency || "Monthly",
            allocate_on_day: type.allocate_on_day || "Last Day",
            rounding: type.rounding ? String(type.rounding) : "None",
        });

        setEncashmentOpen(isEnc);
        setEarnedLeaveOpen(isEl);
        setIsDialogOpen(true);
    };

    const handleSave = () => {
        if (!form.leave_type_name.trim()) {
            toast.error("Nama tipe cuti wajib diisi");
            return;
        }

        const payload: any = {
            leave_type_name: form.leave_type_name.trim(),
            disabled: form.disabled ? 1 : 0,
            approval_hierarchy: form.approval_hierarchy,
            max_leaves_allowed: Number(form.max_leaves_allowed) || 0,
            applicable_after: Number(form.applicable_after) || 0,
            max_continuous_days_allowed: Number(form.max_continuous_days_allowed) || 0,
            is_carry_forward: form.is_carry_forward ? 1 : 0,
            maximum_carry_forwarded_leaves: form.is_carry_forward ? (Number(form.maximum_carry_forwarded_leaves) || 0) : 0,
            expire_carry_forwarded_leaves_after_days: form.is_carry_forward ? (Number(form.expire_carry_forwarded_leaves_after_days) || 0) : 0,
            is_lwp: form.is_lwp ? 1 : 0,
            is_ppl: form.is_ppl ? 1 : 0,
            fraction_of_daily_salary_per_leave: form.is_ppl ? (Number(form.fraction_of_daily_salary_per_leave) || 0) : 0,
            is_optional_leave: form.is_optional_leave ? 1 : 0,
            allow_negative: form.allow_negative ? 1 : 0,
            allow_over_allocation: form.allow_over_allocation ? 1 : 0,
            include_holiday: form.include_holiday ? 1 : 0,
            is_compensatory: form.is_compensatory ? 1 : 0,
            allow_encashment: form.allow_encashment ? 1 : 0,
            max_encashable_leaves: form.allow_encashment ? (Number(form.max_encashable_leaves) || 0) : 0,
            non_encashable_leaves: form.allow_encashment ? (Number(form.non_encashable_leaves) || 0) : 0,
            earning_component: form.allow_encashment ? (form.earning_component.trim() || "") : "",
            is_earned_leave: form.is_earned_leave ? 1 : 0,
            earned_leave_frequency: form.is_earned_leave ? (form.earned_leave_frequency || "") : "",
            allocate_on_day: form.is_earned_leave ? (form.allocate_on_day || "") : "",
            rounding: form.is_earned_leave && form.rounding !== "None" ? form.rounding : "",
        };

        if (editingType) {
            payload.name = editingType.name;
        }

        saveMutation.mutate(payload);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Master Tipe Cuti</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Kelola berbagai tipe cuti yang tersedia untuk karyawan.</p>
                </div>
                <Button onClick={openCreateDialog} className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-md">
                    <Plus className="h-4 w-4" /> Tambah Tipe Cuti
                </Button>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-zinc-50 dark:bg-zinc-900/50">
                        <TableRow className="border-b border-zinc-200 dark:border-zinc-800">
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Tipe Cuti</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Maks. Alokasi</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Bisa Diakumulasi (Carry Forward)</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Status</TableHead>
                            <TableHead className="text-right font-semibold text-zinc-700 dark:text-zinc-200">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5}>
                                    <Skeleton className="h-10 w-full" />
                                </TableCell>
                            </TableRow>
                        ) : leaveTypes?.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-zinc-500 dark:text-zinc-400">
                                    Belum ada tipe cuti.
                                </TableCell>
                            </TableRow>
                        ) : (
                            leaveTypes?.map((type: any) => {
                                const isDisabled = Boolean(type.disabled ?? type.is_disabled);
                                const displayName = type.leave_type_name || type.name;
                                const isPartiallyPaid = Boolean(type.is_ppl ?? type.is_partially_paid);
                                const isLwp = Boolean(type.is_lwp);
                                const expireDays = Number(type.expire_carry_forwarded_leaves_after_days ?? type.expire_carry_forwarded_leaves) || 0;

                                return (
                                    <TableRow key={type.name} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors border-b border-zinc-100 dark:border-zinc-800/80">
                                        <TableCell className="font-medium text-zinc-900 dark:text-zinc-100 py-3.5">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{displayName}</span>
                                                {isPartiallyPaid && (
                                                    <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-normal bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
                                                        Partially Paid ({Math.round((Number(type.fraction_of_daily_salary_per_leave) || 0.5) * 100)}%)
                                                    </Badge>
                                                )}
                                                {isLwp && (
                                                    <Badge variant="outline" className="text-[10px] h-4 px-1.5 font-normal bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/30">
                                                        LWP
                                                    </Badge>
                                                )}
                                            </div>
                                            {type.leave_type_name && type.name && type.leave_type_name !== type.name && (
                                                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{type.name}</div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-zinc-600 dark:text-zinc-300">
                                            {type.max_leaves_allowed || 0} hari
                                        </TableCell>
                                        <TableCell>
                                            {type.is_carry_forward ? (
                                                <div className="space-y-0.5">
                                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20">
                                                        Ya
                                                    </Badge>
                                                    {(Number(type.maximum_carry_forwarded_leaves) > 0 || expireDays > 0) && (
                                                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                                            {Number(type.maximum_carry_forwarded_leaves) > 0 && `Maks: ${type.maximum_carry_forwarded_leaves} hari`}
                                                            {expireDays > 0 && ` • Exp: ${expireDays} hr`}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <Badge variant="outline" className="text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700">
                                                    Tidak
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {isDisabled ? (
                                                <Badge variant="outline" className="text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30">
                                                    Nonaktif
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30">
                                                    Aktif
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right space-x-1">
                                            <Button variant="ghost" size="icon" onClick={() => openEditDialog(type)} className="hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400" title="Edit Tipe Cuti">
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            {isDisabled ? (
                                                <Button variant="ghost" size="icon" onClick={() => activateMutation.mutate(type.name)} disabled={activateMutation.isPending} className="hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" title="Aktifkan Tipe Cuti">
                                                    <CheckCircle2 className="h-4 w-4" />
                                                </Button>
                                            ) : (
                                                <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(type.name)} disabled={deleteMutation.isPending} className="hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400" title="Nonaktifkan Tipe Cuti">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[760px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    <DialogHeader className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                        <DialogTitle className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 flex items-center justify-between pr-4">
                            <div className="flex items-center gap-2">
                                <span>{editingType ? "Ubah Tipe Cuti" : "Tambah Tipe Cuti"}</span>
                                {editingType && (
                                    <Badge variant="outline" className="text-xs font-normal bg-zinc-50 dark:bg-zinc-900">
                                        {editingType.name}
                                    </Badge>
                                )}
                            </div>
                        </DialogTitle>
                    </DialogHeader>

                    {/* Scrollable Form Body */}
                    <div className="px-6 py-5 overflow-y-auto space-y-6 flex-1 text-sm">
                        {/* Section 1: Identitas & Status Dasar */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                    Nama Tipe Cuti <span className="text-red-500">*</span>
                                </Label>
                                <Input 
                                    value={form.leave_type_name} 
                                    onChange={(e) => setForm({...form, leave_type_name: e.target.value})}
                                    placeholder="Contoh: Casual Leave [DIS]"
                                    className="h-9 focus-visible:ring-indigo-500 text-xs"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                    ID / Dokumen Tipe Cuti {editingType ? "" : "(Opsional)"}
                                </Label>
                                <Input 
                                    value={editingType ? form.name : (form.name || form.leave_type_name)} 
                                    onChange={(e) => setForm({...form, name: e.target.value})}
                                    disabled={!!editingType}
                                    placeholder={form.leave_type_name || "Otomatis dari nama"}
                                    className="h-9 focus-visible:ring-indigo-500 text-xs"
                                />
                            </div>
                        </div>

                        {/* Section 2: General Settings (Two Columns - Matches Frappe Desk) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                            {/* Kolom Kiri */}
                            <div className="space-y-4">
                                <div className="flex items-center space-x-2">
                                    <Checkbox 
                                        id="disabled"
                                        checked={form.disabled}
                                        onCheckedChange={(c) => setForm({...form, disabled: Boolean(c)})}
                                    />
                                    <Label htmlFor="disabled" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                        Nonaktifkan Tipe Cuti (Disabled)
                                    </Label>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                        Hirarki Persetujuan (Approval Hierarchy)
                                    </Label>
                                    <Select 
                                        value={form.approval_hierarchy}
                                        onValueChange={(val) => setForm({...form, approval_hierarchy: val})}
                                    >
                                        <SelectTrigger className="h-9 text-xs">
                                            <SelectValue placeholder="Pilih hirarki approval" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="HR Only">Hanya HR (HR Only)</SelectItem>
                                            <SelectItem value="Direct Manager > HR">Atasan Langsung &gt; HR</SelectItem>
                                            <SelectItem value="Manager > Department Head > HR">Manajer &gt; Kepala Departemen &gt; HR</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="text-[11px] text-muted-foreground leading-snug">
                                        Alur approval persetujuan: HR langsung, atau melewati persetujuan atasan bertingkat.
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                        Maksimum Alokasi Cuti per Periode
                                    </Label>
                                    <Input 
                                        type="number"
                                        min={0}
                                        value={form.max_leaves_allowed} 
                                        onChange={(e) => setForm({...form, max_leaves_allowed: parseFloat(e.target.value) || 0})}
                                        className="h-9 text-xs"
                                        placeholder="0"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                        Boleh Mengajukan Cuti Setelah (Hari Kalender)
                                    </Label>
                                    <Input 
                                        type="number"
                                        min={0}
                                        value={form.applicable_after} 
                                        onChange={(e) => setForm({...form, applicable_after: parseInt(e.target.value) || 0})}
                                        className="h-9 text-xs"
                                        placeholder="0"
                                    />
                                    <p className="text-[11px] text-muted-foreground leading-snug">
                                        Jumlah hari kalender minimum sejak tanggal bergabung untuk mengajukan cuti ini
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                        Maksimum Cuti Berturut-turut yang Diizinkan
                                    </Label>
                                    <Input 
                                        type="number"
                                        min={0}
                                        value={form.max_continuous_days_allowed} 
                                        onChange={(e) => setForm({...form, max_continuous_days_allowed: parseInt(e.target.value) || 0})}
                                        className="h-9 text-xs"
                                        placeholder="0"
                                    />
                                </div>
                            </div>

                            {/* Kolom Kanan */}
                            <div className="space-y-3.5">
                                <div className="space-y-2">
                                    <div className="flex items-start space-x-2.5">
                                        <Checkbox 
                                            id="is_carry_forward"
                                            checked={form.is_carry_forward}
                                            onCheckedChange={(c) => setForm({...form, is_carry_forward: Boolean(c)})}
                                            className="mt-0.5"
                                        />
                                        <div className="space-y-0.5 leading-none">
                                            <Label htmlFor="is_carry_forward" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                                Bisa Diakumulasi (Carry Forward)
                                            </Label>
                                            <p className="text-[11px] text-muted-foreground leading-snug">
                                                Sisa cuti dapat diakumulasikan ke periode berikutnya.
                                            </p>
                                        </div>
                                    </div>
                                    {form.is_carry_forward && (
                                        <div className="ml-6 space-y-2.5 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 animate-in fade-in duration-200">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="maximum_carry_forwarded_leaves" className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                    Maksimum Cuti yang Dapat Diakumulasikan
                                                </Label>
                                                <Input 
                                                    id="maximum_carry_forwarded_leaves"
                                                    type="number"
                                                    min={0}
                                                    value={form.maximum_carry_forwarded_leaves} 
                                                    onChange={(e) => setForm({...form, maximum_carry_forwarded_leaves: parseFloat(e.target.value) || 0})}
                                                    className="h-8 text-xs"
                                                    placeholder="0"
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label htmlFor="expire_carry_forwarded_leaves_after_days" className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                    Masa Berlaku Cuti Akumulasi (Hari)
                                                </Label>
                                                <Input 
                                                    id="expire_carry_forwarded_leaves_after_days"
                                                    type="number"
                                                    min={0}
                                                    value={form.expire_carry_forwarded_leaves_after_days} 
                                                    onChange={(e) => setForm({...form, expire_carry_forwarded_leaves_after_days: parseInt(e.target.value) || 0})}
                                                    className="h-8 text-xs"
                                                    placeholder="0"
                                                />
                                                <p className="text-[11px] text-muted-foreground leading-snug">
                                                    Masa berlaku cuti akumulasi, dalam hari (0 = tidak kedaluwarsa)
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center space-x-2.5">
                                    <Checkbox 
                                        id="is_lwp"
                                        checked={form.is_lwp}
                                        onCheckedChange={(c) => {
                                            const val = Boolean(c);
                                            setForm({
                                                ...form, 
                                                is_lwp: val,
                                                ...(val ? { is_ppl: false } : {})
                                            });
                                        }}
                                    />
                                    <Label htmlFor="is_lwp" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                        Cuti Tanpa Gaji (Leave Without Pay)
                                    </Label>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2.5">
                                        <Checkbox 
                                            id="is_ppl"
                                            checked={form.is_ppl}
                                            disabled={form.is_lwp}
                                            onCheckedChange={(c) => {
                                                const val = Boolean(c);
                                                setForm({
                                                    ...form, 
                                                    is_ppl: val,
                                                    ...(val ? { is_lwp: false } : {})
                                                });
                                            }}
                                        />
                                        <Label 
                                            htmlFor="is_ppl" 
                                            className={`text-xs font-medium ${form.is_lwp ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} text-zinc-800 dark:text-zinc-200`}
                                        >
                                            Cuti Berbayar Sebagian (Partially Paid Leave)
                                        </Label>
                                    </div>
                                    {form.is_ppl && !form.is_lwp && (
                                        <div className="ml-6 space-y-1.5 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 animate-in fade-in duration-200">
                                            <Label htmlFor="fraction_of_daily_salary_per_leave" className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                Porsi Gaji Harian per Hari Cuti
                                            </Label>
                                            <div className="flex items-center gap-2">
                                                <Input 
                                                    id="fraction_of_daily_salary_per_leave"
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    max="1"
                                                    value={form.fraction_of_daily_salary_per_leave}
                                                    onChange={(e) => setForm({ ...form, fraction_of_daily_salary_per_leave: parseFloat(e.target.value) || 0 })}
                                                    className="h-8 text-xs max-w-[120px]"
                                                    placeholder="0.5"
                                                />
                                                <span className="text-[11px] text-muted-foreground font-medium">
                                                    ({Math.round((Number(form.fraction_of_daily_salary_per_leave) || 0) * 100)}% gaji harian)
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground leading-snug">
                                                Porsi gaji harian yang dibayarkan untuk tipe cuti ini (contoh: 0.5 untuk 50%).
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-start space-x-2.5">
                                    <Checkbox 
                                        id="is_optional_leave"
                                        checked={form.is_optional_leave}
                                        onCheckedChange={(c) => setForm({...form, is_optional_leave: Boolean(c)})}
                                        className="mt-0.5"
                                    />
                                    <div className="space-y-0.5 leading-none">
                                        <Label htmlFor="is_optional_leave" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                            Cuti Bersifat Opsional (Optional Leave)
                                        </Label>
                                        <p className="text-[11px] text-muted-foreground leading-snug">
                                            Cuti ini merupakan hari libur yang diizinkan perusahaan, namun pemanfaatannya bersifat opsional bagi karyawan.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center space-x-2.5">
                                    <Checkbox 
                                        id="allow_negative"
                                        checked={form.allow_negative}
                                        onCheckedChange={(c) => setForm({...form, allow_negative: Boolean(c)})}
                                    />
                                    <Label htmlFor="allow_negative" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                        Izinkan Saldo Negatif
                                    </Label>
                                </div>

                                <div className="flex items-start space-x-2.5">
                                    <Checkbox 
                                        id="allow_over_allocation"
                                        checked={form.allow_over_allocation}
                                        onCheckedChange={(c) => setForm({...form, allow_over_allocation: Boolean(c)})}
                                        className="mt-0.5"
                                    />
                                    <div className="space-y-0.5 leading-none">
                                        <Label htmlFor="allow_over_allocation" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                            Izinkan Alokasi Melebihi Batas (Allow Over Allocation)
                                        </Label>
                                        <p className="text-[11px] text-muted-foreground leading-snug">
                                            Mengizinkan alokasi cuti melebihi jumlah hari dalam periode alokasi.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center space-x-2.5">
                                    <Checkbox 
                                        id="include_holiday"
                                        checked={form.include_holiday}
                                        onCheckedChange={(c) => setForm({...form, include_holiday: Boolean(c)})}
                                    />
                                    <Label htmlFor="include_holiday" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                        Hitung hari libur dalam masa cuti sebagai cuti
                                    </Label>
                                </div>

                                <div className="flex items-center space-x-2.5">
                                    <Checkbox 
                                        id="is_compensatory"
                                        checked={form.is_compensatory}
                                        onCheckedChange={(c) => setForm({...form, is_compensatory: Boolean(c)})}
                                    />
                                    <Label htmlFor="is_compensatory" className="text-xs font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
                                        Merupakan Cuti Kompensasi (Compensatory Leave)
                                    </Label>
                                </div>
                            </div>
                        </div>

                        {/* Section 3: Encashment (Collapsible) */}
                        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-white dark:bg-zinc-950">
                            <button 
                                type="button"
                                onClick={() => setEncashmentOpen(!encashmentOpen)}
                                className="w-full flex items-center justify-between px-4 py-3 bg-zinc-50/80 dark:bg-zinc-900/60 hover:bg-zinc-100/80 dark:hover:bg-zinc-900 text-left transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">Pencairan Cuti (Encashment)</span>
                                    {form.allow_encashment && (
                                        <Badge className="bg-blue-100 text-blue-700 text-[10px] h-4 px-1.5 hover:bg-blue-100 font-normal">
                                            Aktif
                                        </Badge>
                                    )}
                                </div>
                                {encashmentOpen ? <ChevronUp className="h-4 w-4 text-zinc-500" /> : <ChevronDown className="h-4 w-4 text-zinc-500" />}
                            </button>
                            {encashmentOpen && (
                                <div className="p-4 space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox 
                                            id="allow_encashment"
                                            checked={form.allow_encashment}
                                            onCheckedChange={(c) => {
                                                const val = Boolean(c);
                                                setForm({...form, allow_encashment: val});
                                            }}
                                        />
                                        <Label htmlFor="allow_encashment" className="text-xs font-semibold cursor-pointer text-zinc-800 dark:text-zinc-200">
                                            Izinkan Pencairan Cuti (Encashment)
                                        </Label>
                                    </div>

                                    {form.allow_encashment && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                                            <div className="space-y-4">
                                                <div className="space-y-1.5">
                                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                        Maksimum Cuti yang Dapat Dicairkan
                                                    </Label>
                                                    <Input 
                                                        type="number"
                                                        min={0}
                                                        value={form.max_encashable_leaves} 
                                                        onChange={(e) => setForm({...form, max_encashable_leaves: parseFloat(e.target.value) || 0})}
                                                        className="h-9 text-xs"
                                                        placeholder="0"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                        Cuti yang Tidak Dapat Dicairkan (Non-Encashable)
                                                    </Label>
                                                    <Input 
                                                        type="number"
                                                        min={0}
                                                        value={form.non_encashable_leaves} 
                                                        onChange={(e) => setForm({...form, non_encashable_leaves: parseFloat(e.target.value) || 0})}
                                                        className="h-9 text-xs"
                                                        placeholder="0"
                                                    />
                                                    <p className="text-[11px] text-muted-foreground leading-snug">
                                                        Menentukan jumlah sisa cuti yang tidak boleh dicairkan. Contoh: jika saldo cuti 10 dan Non-Encashable 4, maka yang dapat dicairkan adalah 6 hari, sementara 4 hari sisanya dapat diakumulasikan atau hangus.
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                    Komponen Pendapatan (Payroll Earning Component)
                                                </Label>
                                                <Input 
                                                    value={form.earning_component} 
                                                    onChange={(e) => setForm({...form, earning_component: e.target.value})}
                                                    className="h-9 text-xs"
                                                    placeholder="Contoh: Leave Encashment"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Section 4: Earned Leave (Collapsible) */}
                        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-white dark:bg-zinc-950">
                            <button 
                                type="button"
                                onClick={() => setEarnedLeaveOpen(!earnedLeaveOpen)}
                                className="w-full flex items-center justify-between px-4 py-3 bg-zinc-50/80 dark:bg-zinc-900/60 hover:bg-zinc-100/80 dark:hover:bg-zinc-900 text-left transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">Cuti Akrual Berkala (Earned Leave)</span>
                                    {form.is_earned_leave && (
                                        <Badge className="bg-amber-100 text-amber-700 text-[10px] h-4 px-1.5 hover:bg-amber-100 font-normal">
                                            Aktif
                                        </Badge>
                                    )}
                                </div>
                                {earnedLeaveOpen ? <ChevronUp className="h-4 w-4 text-zinc-500" /> : <ChevronDown className="h-4 w-4 text-zinc-500" />}
                            </button>
                            {earnedLeaveOpen && (
                                <div className="p-4 space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox 
                                            id="is_earned_leave"
                                            checked={form.is_earned_leave}
                                            onCheckedChange={(c) => {
                                                const val = Boolean(c);
                                                setForm({...form, is_earned_leave: val});
                                            }}
                                        />
                                        <Label htmlFor="is_earned_leave" className="text-xs font-semibold cursor-pointer text-zinc-800 dark:text-zinc-200">
                                            Cuti Diperoleh Berkala (Earned Leave)
                                        </Label>
                                    </div>

                                    {form.is_earned_leave && (
                                        <div className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-1.5">
                                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                        Frekuensi Akrual Cuti
                                                    </Label>
                                                    <Select 
                                                        value={form.earned_leave_frequency}
                                                        onValueChange={(val) => setForm({...form, earned_leave_frequency: val})}
                                                    >
                                                        <SelectTrigger className="h-9 text-xs">
                                                            <SelectValue placeholder="Pilih frekuensi" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="Monthly">Bulanan (Monthly)</SelectItem>
                                                            <SelectItem value="Quarterly">Triwulanan (Quarterly)</SelectItem>
                                                            <SelectItem value="Half-Yearly">Semesteran (Half-Yearly)</SelectItem>
                                                            <SelectItem value="Yearly">Tahunan (Yearly)</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                        Hari Alokasi Cuti
                                                    </Label>
                                                    <Select 
                                                        value={form.allocate_on_day}
                                                        onValueChange={(val) => setForm({...form, allocate_on_day: val})}
                                                    >
                                                        <SelectTrigger className="h-9 text-xs">
                                                            <SelectValue placeholder="Pilih hari alokasi" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="First Day">Hari Pertama (First Day)</SelectItem>
                                                            <SelectItem value="Last Day">Hari Terakhir (Last Day)</SelectItem>
                                                            <SelectItem value="Date of Joining">Tanggal Bergabung (Date of Joining)</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <p className="text-[11px] text-muted-foreground leading-snug">
                                                        Hari dalam bulan ketika jatah cuti otomatis dialokasikan
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-1.5 md:w-1/2">
                                                <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                    Pembulatan Angka (Rounding)
                                                </Label>
                                                <Select 
                                                    value={form.rounding}
                                                    onValueChange={(val) => setForm({...form, rounding: val})}
                                                >
                                                    <SelectTrigger className="h-9 text-xs">
                                                        <SelectValue placeholder="Pilih pembulatan" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="0.25">0.25</SelectItem>
                                                        <SelectItem value="0.5">0.5</SelectItem>
                                                        <SelectItem value="1.0">1.0</SelectItem>
                                                        <SelectItem value="None">Tidak Dibulatkan (None)</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="px-6 py-3.5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-end gap-2">
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="hover:bg-slate-100">
                            Batal
                        </Button>
                        <Button onClick={handleSave} disabled={saveMutation.isPending} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm">
                            {saveMutation.isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
