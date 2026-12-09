"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Users, Trash2, Loader2, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
    fetchEmployeeGroups,
    fetchEmployeeGroupDetail,
    createEmployeeGroup,
    updateEmployeeGroup,
    deleteEmployeeGroup,
    fetchEmployees,
} from "@/lib/api-hrms";

export default function MainPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<any | null>(null);
    const [formName, setFormName] = useState("");
    const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
    const [employeeSearch, setEmployeeSearch] = useState("");
    const [formError, setFormError] = useState("");
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);

    const { data: groups = [], isLoading } = useQuery({
        queryKey: ["employee-groups"],
        queryFn: () => fetchEmployeeGroups(),
    });

    const { data: employees = [], isLoading: employeesLoading } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
    });

    const createMutation = useMutation({
        mutationFn: (payload: { employee_group_name: string; employee_ids?: string[] }) =>
            createEmployeeGroup(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["employee-groups"] });
            setIsDialogOpen(false);
            setFormName("");
            setSelectedEmployees([]);
            toast.success("Grup karyawan berhasil dibuat");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const updateMutation = useMutation({
        mutationFn: (payload: { name: string; employee_ids: string[]; employee_group_name?: string }) =>
            updateEmployeeGroup(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["employee-groups"] });
            setIsDialogOpen(false);
            setEditingGroup(null);
            setFormName("");
            setSelectedEmployees([]);
            toast.success("Grup karyawan berhasil diperbarui");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const deleteMutation = useMutation({
        mutationFn: deleteEmployeeGroup,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["employee-groups"] });
            toast.success("Grup karyawan berhasil dinonaktifkan");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const filtered = groups.filter((g: any) =>
        (g.employee_group_name || g.name || "").toLowerCase().includes(search.toLowerCase())
    );

    const filteredEmployees = (employees || []).filter((emp: any) => {
        const q = employeeSearch.toLowerCase();
        const name = (emp.employee_name || "").toLowerCase();
        const id = (emp.name || "").toLowerCase();
        const dept = (emp.department || "").toLowerCase();
        return name.includes(q) || id.includes(q) || dept.includes(q);
    });

    const openCreateModal = () => {
        setEditingGroup(null);
        setFormName("");
        setSelectedEmployees([]);
        setEmployeeSearch("");
        setFormError("");
        setIsLoadingDetail(false);
        setIsDialogOpen(true);
    };

    const extractEmpId = (m: any): string => {
        if (!m) return "";
        const raw = typeof m === "string" ? m : (m.employee || m.employee_id || m.name || "");
        if (typeof raw === "string" && raw.includes(":")) {
            return raw.split(":")[0].trim();
        }
        return typeof raw === "string" ? raw.trim() : String(raw);
    };

    const openEditModal = (group: any) => {
        setEditingGroup(group);
        setFormName(group.employee_group_name || group.name || "");
        setFormError("");
        setEmployeeSearch("");
        setIsDialogOpen(true);

        const initialMembers = (group.employee_list || []).map(extractEmpId).filter(Boolean);
        setSelectedEmployees(initialMembers);

        setIsLoadingDetail(true);
        fetchEmployeeGroupDetail(group.name)
            .then((detail) => {
                if (detail) {
                    let members = detail.employee_list || detail.employees || detail.employee_group_table || detail.members || [];
                    if (!Array.isArray(members)) {
                        for (const key of Object.keys(detail)) {
                            if (Array.isArray(detail[key]) && key !== "_comments" && key !== "_liked_by") {
                                members = detail[key];
                                break;
                            }
                        }
                    }
                    if (Array.isArray(members) && members.length > 0) {
                        const ids = members.map(extractEmpId).filter(Boolean);
                        setSelectedEmployees(ids);
                    }
                }
            })
            .catch((err) => {
                console.error("openEditModal detail error:", err);
            })
            .finally(() => {
                setIsLoadingDetail(false);
            });
    };

    const toggleEmployee = (empId: string) => {
        const cleanId = extractEmpId(empId);
        setSelectedEmployees((prev) => {
            const exists = prev.some((id) => extractEmpId(id) === cleanId);
            return exists ? prev.filter((id) => extractEmpId(id) !== cleanId) : [...prev, cleanId];
        });
    };

    const handleSelectAllFiltered = () => {
        const filteredIds = filteredEmployees.map((e: any) => e.name);
        const combined = Array.from(new Set([...selectedEmployees, ...filteredIds]));
        setSelectedEmployees(combined);
    };

    const handleClearSelected = () => {
        setSelectedEmployees([]);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = formName.trim();
        if (!trimmed) {
            setFormError("Nama grup wajib diisi");
            toast.error("Nama grup wajib diisi");
            return;
        }
        setFormError("");

        if (editingGroup) {
            updateMutation.mutate({
                name: editingGroup.name,
                employee_group_name: trimmed,
                employee_ids: selectedEmployees,
            });
        } else {
            createMutation.mutate({
                employee_group_name: trimmed,
                employee_ids: selectedEmployees,
            });
        }
    };

    const isSubmitting = createMutation.isPending || updateMutation.isPending;

    return (
        <div className="w-full pb-12">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-1">
                    <Users className="h-6 w-6 text-[#CD4849]" />
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 uppercase">Grup Karyawan</h1>
                </div>
                <p className="text-slate-500 dark:text-zinc-400 text-sm">Kelola grup / kelompok karyawan untuk mempermudah pengaturan kebijakan absensi, cuti, dan shift.</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input placeholder="Cari grup karyawan..." className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <Button onClick={openCreateModal} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm gap-2">
                    <Plus className="h-4 w-4" /> Tambah Grup
                </Button>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <form onSubmit={handleSubmit} noValidate>
                        <DialogHeader>
                            <DialogTitle>{editingGroup ? "Edit Grup Karyawan" : "Tambah Grup Karyawan Baru"}</DialogTitle>
                            <DialogDescription>
                                {editingGroup
                                    ? "Perbarui informasi dan daftar anggota grup karyawan."
                                    : "Masukkan nama grup dan pilih karyawan yang tergabung di dalamnya."}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="group-name">
                                    Nama Grup <span className="text-red-500 font-bold ml-0.5" aria-hidden="true">*</span>
                                </Label>
                                <Input
                                    id="group-name"
                                    placeholder="Contoh: Tim Engineering, Staff Lapangan"
                                    value={formName}
                                    onChange={(e) => {
                                        setFormName(e.target.value);
                                        if (formError) setFormError("");
                                    }}
                                    required
                                    aria-required="true"
                                    aria-invalid={!!formError}
                                    className={formError ? "border-red-500 focus-visible:ring-red-500" : ""}
                                />
                                {formError && (
                                    <p className="text-xs text-red-500 font-medium">{formError}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-medium">
                                        Anggota Karyawan{" "}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            ({selectedEmployees.length} dipilih)
                                        </span>
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        {filteredEmployees.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleSelectAllFiltered}
                                                className="text-xs text-[#CD4849] hover:underline font-medium"
                                            >
                                                Pilih Semua
                                            </button>
                                        )}
                                        {selectedEmployees.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleClearSelected}
                                                className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-zinc-300 font-medium"
                                            >
                                                Reset
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="relative">
                                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                    <Input
                                        placeholder="Cari nama atau ID karyawan..."
                                        value={employeeSearch}
                                        onChange={(e) => setEmployeeSearch(e.target.value)}
                                        className="pl-8 h-9 text-xs bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                                    />
                                </div>

                                <div className="border border-slate-200 dark:border-zinc-800 rounded-lg p-2 max-h-52 overflow-y-auto space-y-1 bg-slate-50/50 dark:bg-zinc-900/50">
                                    {isLoadingDetail || employeesLoading ? (
                                        <div className="py-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#CD4849]" /> Memuat daftar anggota...
                                        </div>
                                    ) : filteredEmployees.length === 0 ? (
                                        <div className="py-6 text-center text-xs text-muted-foreground">
                                            {employeeSearch ? "Tidak ada karyawan yang cocok." : "Belum ada data karyawan."}
                                        </div>
                                    ) : (
                                        filteredEmployees.map((emp: any) => {
                                            const isChecked = selectedEmployees.some(
                                                (id) => extractEmpId(id) === emp.name || id === emp.name || id === emp.employee_name
                                            );
                                            return (
                                                <div
                                                    key={emp.name}
                                                    onClick={() => toggleEmployee(emp.name)}
                                                    className={`flex items-center justify-between p-2 rounded-md text-xs cursor-pointer transition-colors ${
                                                        isChecked
                                                            ? "bg-red-50 dark:bg-red-950/30 text-slate-900 dark:text-zinc-100 font-medium"
                                                            : "hover:bg-slate-100 dark:hover:bg-zinc-800/60 text-slate-700 dark:text-zinc-300"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <Checkbox
                                                            checked={isChecked}
                                                            onCheckedChange={() => toggleEmployee(emp.name)}
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                        <div className="truncate">
                                                            <span className="truncate">{emp.employee_name || emp.name}</span>
                                                            <span className="text-[11px] text-muted-foreground ml-1.5">
                                                                ({emp.name})
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {emp.department && (
                                                        <Badge
                                                            variant="outline"
                                                            className="text-[10px] shrink-0 font-normal py-0 px-1.5 border-slate-200 dark:border-zinc-700"
                                                        >
                                                            {emp.department}
                                                        </Badge>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button type="submit" className="bg-[#CD4849] hover:bg-[#B13540] text-white" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                                {editingGroup ? "Perbarui" : "Simpan"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 dark:bg-zinc-900/50">
                            <TableHead className="font-semibold">Nama Grup</TableHead>
                            <TableHead className="font-semibold">Jumlah Anggota</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                            <TableHead className="font-semibold text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                                    {search ? "Tidak ada grup yang cocok." : "Belum ada data grup karyawan."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((g: any) => {
                                const memberCount = Array.isArray(g.employee_list)
                                    ? g.employee_list.length
                                    : (g.member_count ?? 0);

                                return (
                                    <TableRow key={g.name} className="hover:bg-slate-50 dark:bg-zinc-900/50">
                                        <TableCell className="font-medium text-slate-900 dark:text-zinc-100">
                                            {g.employee_group_name || g.name}
                                        </TableCell>
                                        <TableCell className="text-slate-600 dark:text-zinc-300">
                                            <div className="flex items-center gap-1.5">
                                                <Users className="h-3.5 w-3.5 text-slate-400" />
                                                <span>{memberCount} Karyawan</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={g.custom_disabled
                                                ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400"
                                                : "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-400"
                                            }>
                                                {g.custom_disabled ? "Nonaktif" : "Aktif"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                {!g.custom_disabled && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400"
                                                        onClick={() => openEditModal(g)}
                                                        title="Edit Grup & Anggota"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {!g.custom_disabled && (
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-slate-400 hover:text-red-500"
                                                                title="Nonaktifkan Grup"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Nonaktifkan Grup Karyawan</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    Apakah Anda yakin ingin menonaktifkan grup <strong>{g.employee_group_name || g.name}</strong>?
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                                                <AlertDialogAction
                                                                    className="bg-red-600 hover:bg-red-700 text-white"
                                                                    onClick={() => deleteMutation.mutate(g.name)}
                                                                >
                                                                    Nonaktifkan
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

