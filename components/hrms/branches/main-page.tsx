"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, MapPin, Trash2, Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { fetchBranches, createBranch, updateBranch, deleteBranch } from "@/lib/api-hrms";

export default function MainPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editOriginalName, setEditOriginalName] = useState("");
    const [formName, setFormName] = useState("");

    const { data: branches = [], isLoading } = useQuery({
        queryKey: ["branches"],
        queryFn: () => fetchBranches({ include_disabled: 1 }),
    });

    const createMutation = useMutation({
        mutationFn: createBranch,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["branches"] });
            closeDialog();
            toast.success("Cabang berhasil dibuat");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const updateMutation = useMutation({
        mutationFn: (payload: { name: string; branch: string }) => updateBranch(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["branches"] });
            closeDialog();
            toast.success("Cabang berhasil diupdate");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const deleteMutation = useMutation({
        mutationFn: deleteBranch,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["branches"] });
            toast.success("Cabang berhasil dinonaktifkan");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const filtered = branches.filter((b: any) =>
        (b.branch || b.name || "").toLowerCase().includes(search.toLowerCase())
    );

    const closeDialog = () => {
        setIsDialogOpen(false);
        setIsEditMode(false);
        setEditOriginalName("");
        setFormName("");
    };

    const handleSave = () => {
        if (!formName.trim()) { toast.error("Nama cabang wajib diisi"); return; }
        if (isEditMode) {
            updateMutation.mutate({ name: editOriginalName, branch: formName.trim() });
        } else {
            createMutation.mutate({ branch: formName.trim() });
        }
    };

    const handleEdit = (b: any) => {
        setIsEditMode(true);
        setEditOriginalName(b.name);
        setFormName(b.branch || b.name);
        setIsDialogOpen(true);
    };

    return (
        <div className="w-full pb-12">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-1">
                    <MapPin className="h-6 w-6 text-[#CD4849]" />
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 uppercase">Cabang</h1>
                </div>
                <p className="text-slate-500 dark:text-zinc-400 text-sm">Kelola data cabang perusahaan Anda.</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input placeholder="Cari cabang..." className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <Dialog open={isDialogOpen} onOpenChange={(v) => { if (!v) closeDialog(); else setIsDialogOpen(true); }}>
                    <DialogTrigger asChild>
                        <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm gap-2">
                            <Plus className="h-4 w-4" /> Tambah Cabang
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{isEditMode ? "Edit Cabang" : "Tambah Cabang Baru"}</DialogTitle>
                            <DialogDescription>{isEditMode ? "Ubah nama cabang. Ini akan me-rename dokumen di backend." : "Masukkan nama cabang baru."}</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Nama Cabang *</Label>
                                <Input placeholder="Contoh: Kantor Pusat Jakarta" value={formName} onChange={(e) => setFormName(e.target.value)} />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={closeDialog}>Batal</Button>
                            <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white" onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
                                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                                Simpan
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 dark:bg-zinc-900/50">
                            <TableHead className="font-semibold">Nama Cabang</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                            <TableHead className="font-semibold text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                                    {search ? "Tidak ada cabang yang cocok." : "Belum ada data cabang."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((b: any) => (
                                <TableRow key={b.name} className="hover:bg-slate-50 dark:bg-zinc-900/50">
                                    <TableCell className="font-medium">{b.branch || b.name}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={b.custom_disabled
                                            ? "bg-red-50 text-red-600 border-red-200"
                                            : "bg-emerald-50 text-emerald-600 border-emerald-200"
                                        }>
                                            {b.custom_disabled ? "Nonaktif" : "Aktif"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right space-x-1">
                                        {!b.custom_disabled && (
                                            <>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-500" onClick={() => handleEdit(b)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-500">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Nonaktifkan Cabang</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Apakah Anda yakin ingin menonaktifkan cabang <strong>{b.branch || b.name}</strong>? Cabang yang masih digunakan karyawan aktif tidak bisa dinonaktifkan.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Batal</AlertDialogCancel>
                                                            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => deleteMutation.mutate(b.name)}>
                                                                Nonaktifkan
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
