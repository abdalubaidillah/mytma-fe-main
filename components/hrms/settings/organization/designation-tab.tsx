"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Ban, Search, Briefcase } from "lucide-react";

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
    fetchDesignations,
    createDesignation,
    updateDesignation,
    deleteDesignation,
    type Designation,
} from "@/lib/api-hrms";

const EMPTY_FORM = {
    designation_name: "",
    description: "",
};

export function DesignationTab() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Designation | null>(null);
    const [disableTarget, setDisableTarget] = useState<Designation | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);

    const { data: designations, isLoading } = useQuery({
        queryKey: ["designations", { include_disabled: 1 }],
        queryFn: () => fetchDesignations({ include_disabled: 1 }),
    });

    const saveMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (editingItem) {
                return await updateDesignation({
                    name: editingItem.name || "",
                    description: payload.description,
                });
            }
            return await createDesignation(payload);
        },
        onSuccess: () => {
            toast.success(editingItem ? "Jabatan berhasil diperbarui" : "Jabatan berhasil ditambahkan");
            queryClient.invalidateQueries({ queryKey: ["designations"] });
            closeDialog();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan jabatan");
        },
    });

    const disableMutation = useMutation({
        mutationFn: (name: string) => deleteDesignation(name),
        onSuccess: () => {
            toast.success("Jabatan berhasil dinonaktifkan");
            queryClient.invalidateQueries({ queryKey: ["designations"] });
            setDisableTarget(null);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan jabatan");
            setDisableTarget(null);
        },
    });

    const openCreateDialog = () => {
        setEditingItem(null);
        setForm(EMPTY_FORM);
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: Designation) => {
        setEditingItem(item);
        setForm({
            designation_name: item.designation_name || item.name || "",
            description: item.description || "",
        });
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingItem(null);
        setForm(EMPTY_FORM);
    };

    const handleSave = () => {
        if (!form.designation_name.trim()) {
            toast.error("Nama jabatan wajib diisi");
            return;
        }
        saveMutation.mutate(form);
    };

    const filtered = designations?.filter((d) =>
        (d.designation_name || d.name).toLowerCase().includes(search.toLowerCase()) ||
        d.description?.toLowerCase().includes(search.toLowerCase())
    ) || [];

    const activeCount = designations?.filter((d) => !d.custom_disabled).length || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-card-foreground">Jabatan</h2>
                    <p className="text-sm text-muted-foreground">Kelola jabatan/posisi yang tersedia di perusahaan.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900 gap-1.5 px-3 py-1 shrink-0 border-slate-200 dark:border-zinc-800">
                        <Briefcase className="h-3.5 w-3.5" />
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
                    placeholder="Cari jabatan..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                />
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Nama Jabatan</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Deskripsi</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                            <TableHead className="text-right font-semibold text-muted-foreground">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-36" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                                    <Briefcase className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">
                                        {search ? "Tidak ada jabatan yang cocok." : "Belum ada jabatan."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((item) => (
                                <TableRow key={item.name} className={`hover:bg-muted/50 transition-colors ${item.custom_disabled ? "opacity-50" : ""}`}>
                                    <TableCell className="font-medium text-foreground">{item.designation_name || item.name}</TableCell>
                                    <TableCell className="text-muted-foreground max-w-[300px] truncate">{item.description || "—"}</TableCell>
                                    <TableCell>
                                        {item.custom_disabled ? (
                                            <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-200">Nonaktif</Badge>
                                        ) : (
                                            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200">Aktif</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right space-x-1">
                                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} className="hover:bg-blue-50 text-blue-600" title="Edit">
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        {!item.custom_disabled && (
                                            <Button variant="ghost" size="icon" onClick={() => setDisableTarget(item)} className="hover:bg-red-50 text-red-600" title="Nonaktifkan">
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
                            {editingItem ? "Ubah Jabatan" : "Tambah Jabatan"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingItem
                                ? "Perbarui deskripsi jabatan. Nama jabatan tidak dapat diubah."
                                : "Masukkan nama jabatan/posisi baru."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5 py-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">
                                Nama Jabatan <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                value={form.designation_name}
                                onChange={(e) => setForm({ ...form, designation_name: e.target.value })}
                                placeholder="Contoh: Software Engineer"
                                className="focus-visible:ring-[#CD4849]/30"
                                disabled={!!editingItem}
                            />
                            {editingItem && (
                                <p className="text-xs text-muted-foreground">Nama jabatan tidak dapat diubah setelah dibuat.</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">Deskripsi</Label>
                            <Input
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                placeholder="Penjelasan singkat jabatan"
                                className="focus-visible:ring-[#CD4849]/30"
                            />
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
                        <AlertDialogTitle>Nonaktifkan Jabatan?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Jabatan <strong>{disableTarget?.designation_name || disableTarget?.name}</strong> akan dinonaktifkan.
                            Jabatan yang masih digunakan oleh karyawan aktif tidak dapat dinonaktifkan.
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
