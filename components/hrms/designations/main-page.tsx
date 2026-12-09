"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Briefcase, Trash2, Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { fetchDesignations, createDesignation, updateDesignation, deleteDesignation } from "@/lib/api-hrms";
import { cn } from "@/lib/utils";

export default function MainPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editName, setEditName] = useState("");
    const [formName, setFormName] = useState("");
    const [formDescription, setFormDescription] = useState("");
    const [errorName, setErrorName] = useState("");

    const { data: designations = [], isLoading } = useQuery({
        queryKey: ["designations"],
        queryFn: () => fetchDesignations(),
    });

    const createMutation = useMutation({
        mutationFn: createDesignation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["designations"] });
            closeDialog();
            toast.success("Jabatan berhasil dibuat");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const updateMutation = useMutation({
        mutationFn: (payload: { name: string; description?: string }) => updateDesignation(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["designations"] });
            closeDialog();
            toast.success("Jabatan berhasil diupdate");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const deleteMutation = useMutation({
        mutationFn: deleteDesignation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["designations"] });
            toast.success("Jabatan berhasil dinonaktifkan");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const filtered = designations.filter((d: any) =>
        (d.designation_name || d.name || "").toLowerCase().includes(search.toLowerCase())
    );

    const closeDialog = () => {
        setIsDialogOpen(false);
        setIsEditMode(false);
        setEditName("");
        setFormName("");
        setFormDescription("");
        setErrorName("");
    };

    const handleSave = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (isEditMode) {
            updateMutation.mutate({ name: editName, description: formDescription.trim() || undefined });
        } else {
            if (!formName.trim()) {
                setErrorName("Nama jabatan wajib diisi.");
                toast.error("Nama jabatan wajib diisi.");
                return;
            }
            setErrorName("");
            createMutation.mutate({ designation_name: formName.trim(), description: formDescription.trim() || undefined });
        }
    };

    const handleEdit = (d: any) => {
        setIsEditMode(true);
        setEditName(d.name);
        setFormName(d.designation_name || d.name);
        setFormDescription(d.description || "");
        setErrorName("");
        setIsDialogOpen(true);
    };

    return (
        <div className="w-full pb-12">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-1">
                    <Briefcase className="h-6 w-6 text-[#CD4849]" />
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 uppercase">Jabatan</h1>
                </div>
                <p className="text-slate-500 dark:text-zinc-400 text-sm">Kelola data jabatan / designation organisasi Anda.</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input placeholder="Cari jabatan..." className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <Dialog open={isDialogOpen} onOpenChange={(v) => { if (!v) closeDialog(); else setIsDialogOpen(true); }}>
                    <DialogTrigger asChild>
                        <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm gap-2">
                            <Plus className="h-4 w-4" /> Tambah Jabatan
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{isEditMode ? "Edit Jabatan" : "Tambah Jabatan Baru"}</DialogTitle>
                            <DialogDescription>{isEditMode ? "Ubah deskripsi jabatan." : "Masukkan detail jabatan baru."}</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSave} noValidate>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="designation-name" className="text-zinc-700 dark:text-zinc-200">
                                        Nama Jabatan {!isEditMode && <span className="text-red-500 font-bold ml-0.5">*</span>}
                                    </Label>
                                    <Input
                                        id="designation-name"
                                        name="designation-name"
                                        placeholder="Contoh: Software Engineer"
                                        value={formName}
                                        required={!isEditMode}
                                        aria-required={!isEditMode}
                                        aria-invalid={!!errorName}
                                        onChange={(e) => {
                                            setFormName(e.target.value);
                                            if (errorName && e.target.value.trim()) setErrorName("");
                                        }}
                                        onBlur={() => {
                                            if (!isEditMode && !formName.trim()) {
                                                setErrorName("Nama jabatan wajib diisi.");
                                            }
                                        }}
                                        disabled={isEditMode}
                                        className={cn(
                                            "bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800",
                                            errorName && "border-red-500 focus-visible:ring-red-500 ring-1 ring-red-500"
                                        )}
                                    />
                                    {errorName && (
                                        <p className="text-xs text-red-500 font-medium mt-1">
                                            {errorName}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="designation-description" className="text-zinc-700 dark:text-zinc-200">
                                        Deskripsi (Opsional)
                                    </Label>
                                    <Textarea 
                                        id="designation-description"
                                        name="designation-description"
                                        placeholder="Masukkan deskripsi tugas dan tanggung jawab jabatan..." 
                                        value={formDescription} 
                                        onChange={(e) => setFormDescription(e.target.value)} 
                                        rows={4}
                                        className="resize-none bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={closeDialog}>Batal</Button>
                                <Button 
                                    type="submit" 
                                    className="bg-[#CD4849] hover:bg-[#B13540] text-white" 
                                    disabled={createMutation.isPending || updateMutation.isPending}
                                >
                                    {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                                    Simpan
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 dark:bg-zinc-900/50">
                            <TableHead className="font-semibold">Nama Jabatan</TableHead>
                            <TableHead className="font-semibold max-w-xs">Deskripsi</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                            <TableHead className="font-semibold text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                                    {search ? "Tidak ada jabatan yang cocok." : "Belum ada data jabatan."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((d: any) => (
                                <TableRow key={d.name} className="hover:bg-slate-50 dark:bg-zinc-900/50">
                                    <TableCell className="font-medium">{d.designation_name || d.name}</TableCell>
                                    <TableCell className="text-slate-600 dark:text-zinc-300 max-w-xs">
                                        {d.description ? (
                                            <span 
                                                className="block truncate cursor-default" 
                                                title={d.description}
                                            >
                                                {d.description}
                                            </span>
                                        ) : (
                                            "-"
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={d.custom_disabled
                                            ? "bg-red-50 text-red-600 border-red-200"
                                            : "bg-emerald-50 text-emerald-600 border-emerald-200"
                                        }>
                                            {d.custom_disabled ? "Nonaktif" : "Aktif"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right space-x-1">
                                        {!d.custom_disabled && (
                                            <>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-500" onClick={() => handleEdit(d)}>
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
                                                            <AlertDialogTitle>Nonaktifkan Jabatan</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Apakah Anda yakin ingin menonaktifkan jabatan <strong>{d.designation_name || d.name}</strong>? Jabatan yang masih digunakan karyawan aktif tidak bisa dinonaktifkan.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Batal</AlertDialogCancel>
                                                            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => deleteMutation.mutate(d.name)}>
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
