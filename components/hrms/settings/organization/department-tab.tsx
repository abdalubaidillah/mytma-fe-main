"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Ban, Search, Network } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    fetchDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    fetchCompanies,
    type Department,
} from "@/lib/api-hrms";

const EMPTY_FORM = {
    department_name: "",
    company: "",
    parent_department: "",
    custom_department_head: "",
};

export function DepartmentTab() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Department | null>(null);
    const [disableTarget, setDisableTarget] = useState<Department | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);

    const { data: departments, isLoading } = useQuery({
        queryKey: ["departments", { include_disabled: 1 }],
        queryFn: () => fetchDepartments({ include_disabled: 1 }),
    });

    const { data: companies } = useQuery({
        queryKey: ["companies"],
        queryFn: () => fetchCompanies(),
    });

    const saveMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (editingItem) {
                return await updateDepartment({
                    name: editingItem.name || "",
                    ...(payload.department_name && { department_name: payload.department_name }),
                    ...(payload.parent_department && { parent_department: payload.parent_department }),
                    ...(payload.custom_department_head && { custom_department_head: payload.custom_department_head }),
                });
            }
            return await createDepartment(payload);
        },
        onSuccess: () => {
            toast.success(editingItem ? "Departemen berhasil diperbarui" : "Departemen berhasil ditambahkan");
            queryClient.invalidateQueries({ queryKey: ["departments"] });
            closeDialog();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan departemen");
        },
    });

    const disableMutation = useMutation({
        mutationFn: (name: string) => deleteDepartment(name),
        onSuccess: () => {
            toast.success("Departemen berhasil dinonaktifkan");
            queryClient.invalidateQueries({ queryKey: ["departments"] });
            setDisableTarget(null);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan departemen");
            setDisableTarget(null);
        },
    });

    const openCreateDialog = () => {
        setEditingItem(null);
        setForm(EMPTY_FORM);
        setIsDialogOpen(true);
    };

    const openEditDialog = (dept: Department) => {
        setEditingItem(dept);
        setForm({
            department_name: dept.department_name || "",
            company: dept.company || "",
            parent_department: dept.parent_department || "",
            custom_department_head: "",
        });
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingItem(null);
        setForm(EMPTY_FORM);
    };

    const handleSave = () => {
        if (!form.department_name.trim()) {
            toast.error("Nama departemen wajib diisi");
            return;
        }
        if (!editingItem && !form.company) {
            toast.error("Perusahaan wajib dipilih");
            return;
        }
        saveMutation.mutate(form);
    };

    const filtered = departments?.filter((d) =>
        d.department_name.toLowerCase().includes(search.toLowerCase()) ||
        d.company?.toLowerCase().includes(search.toLowerCase())
    ) || [];

    const activeCount = departments?.filter((d) => !d.disabled).length || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-card-foreground">Departemen</h2>
                    <p className="text-sm text-muted-foreground">Kelola departemen dan struktur organisasi perusahaan.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900 gap-1.5 px-3 py-1 shrink-0 border-slate-200 dark:border-zinc-800">
                        <Network className="h-3.5 w-3.5" />
                        {isLoading ? "..." : activeCount} aktif
                    </Badge>
                    <Button onClick={openCreateDialog} className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-md">
                        <Plus className="h-4 w-4" /> Tambah
                    </Button>
                </div>
            </div>

            <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Cari departemen..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                />
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Nama Departemen</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Perusahaan</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Induk</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                            <TableHead className="text-right font-semibold text-muted-foreground">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                    <Network className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">
                                        {search ? "Tidak ada departemen yang cocok." : "Belum ada departemen."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((dept) => (
                                <TableRow key={dept.name} className={`hover:bg-muted/50 transition-colors ${dept.disabled ? "opacity-50" : ""}`}>
                                    <TableCell className="font-medium text-foreground">{dept.department_name}</TableCell>
                                    <TableCell className="text-muted-foreground">{dept.company}</TableCell>
                                    <TableCell className="text-muted-foreground">{dept.parent_department || "—"}</TableCell>
                                    <TableCell>
                                        {dept.disabled ? (
                                            <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-200">Nonaktif</Badge>
                                        ) : (
                                            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200">Aktif</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right space-x-1">
                                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(dept)} className="hover:bg-blue-50 text-blue-600" title="Edit">
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        {!dept.disabled && (
                                            <Button variant="ghost" size="icon" onClick={() => setDisableTarget(dept)} className="hover:bg-red-50 text-red-600" title="Nonaktifkan">
                                                <Ban className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Create/Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setIsDialogOpen(true); }}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl text-card-foreground">
                            {editingItem ? "Ubah Departemen" : "Tambah Departemen"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingItem ? "Perbarui data departemen yang ada." : "Masukkan data departemen baru."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5 py-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">
                                Nama Departemen <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                value={form.department_name}
                                onChange={(e) => setForm({ ...form, department_name: e.target.value })}
                                placeholder="Contoh: IT Development"
                                className="focus-visible:ring-[#CD4849]/30"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">
                                Perusahaan <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={form.company}
                                onValueChange={(v) => setForm({ ...form, company: v })}
                                disabled={!!editingItem}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Pilih perusahaan" />
                                </SelectTrigger>
                                <SelectContent>
                                    {companies?.map((c) => (
                                        <SelectItem key={c.name} value={c.name}>{c.company_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">
                                Departemen Induk
                            </Label>
                            <Select
                                value={form.parent_department || "__none__"}
                                onValueChange={(v) => setForm({ ...form, parent_department: v === "__none__" ? "" : v })}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Pilih departemen induk (opsional)" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="__none__">— Tanpa Induk —</SelectItem>
                                    {departments?.filter((d) => !d.disabled && d.name !== editingItem?.name).map((d) => (
                                        <SelectItem key={d.name} value={d.name}>{d.department_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={closeDialog} className="hover:bg-muted">Batal</Button>
                        <Button onClick={handleSave} disabled={saveMutation.isPending} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm">
                            {saveMutation.isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disable Confirmation */}
            <AlertDialog open={!!disableTarget} onOpenChange={(open) => { if (!open) setDisableTarget(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Nonaktifkan Departemen?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Departemen <strong>{disableTarget?.department_name}</strong> akan dinonaktifkan.
                            Data historis tetap tersimpan dan departemen ini tidak akan muncul di pilihan dropdown.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => disableTarget?.name && disableMutation.mutate(disableTarget.name)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                            disabled={disableMutation.isPending}
                        >
                            {disableMutation.isPending ? "Menonaktifkan..." : "Nonaktifkan"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
