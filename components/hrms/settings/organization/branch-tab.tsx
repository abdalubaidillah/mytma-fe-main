"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Ban, Search, MapPin } from "lucide-react";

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
    fetchBranches,
    createBranch,
    updateBranch,
    deleteBranch,
    type Branch,
} from "@/lib/api-hrms";

export function BranchTab() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Branch | null>(null);
    const [disableTarget, setDisableTarget] = useState<Branch | null>(null);
    const [branchName, setBranchName] = useState("");

    const { data: branches, isLoading } = useQuery({
        queryKey: ["branches", { include_disabled: 1 }],
        queryFn: () => fetchBranches({ include_disabled: 1 }),
    });

    const saveMutation = useMutation({
        mutationFn: async (name: string) => {
            if (editingItem) {
                return await updateBranch({ name: editingItem.name || "", branch: name });
            }
            return await createBranch({ branch: name });
        },
        onSuccess: () => {
            toast.success(editingItem ? "Cabang berhasil diperbarui" : "Cabang berhasil ditambahkan");
            queryClient.invalidateQueries({ queryKey: ["branches"] });
            closeDialog();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan cabang");
        },
    });

    const disableMutation = useMutation({
        mutationFn: (name: string) => deleteBranch(name),
        onSuccess: () => {
            toast.success("Cabang berhasil dinonaktifkan");
            queryClient.invalidateQueries({ queryKey: ["branches"] });
            setDisableTarget(null);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan cabang");
            setDisableTarget(null);
        },
    });

    const openCreateDialog = () => {
        setEditingItem(null);
        setBranchName("");
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: Branch) => {
        setEditingItem(item);
        setBranchName(item.branch || item.name || "");
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingItem(null);
        setBranchName("");
    };

    const handleSave = () => {
        if (!branchName.trim()) {
            toast.error("Nama cabang wajib diisi");
            return;
        }
        saveMutation.mutate(branchName.trim());
    };

    const filtered = branches?.filter((b) =>
        (b.branch || b.name).toLowerCase().includes(search.toLowerCase())
    ) || [];

    const activeCount = branches?.filter((b) => !b.custom_disabled).length || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-card-foreground">Cabang</h2>
                    <p className="text-sm text-muted-foreground">Kelola cabang/lokasi kantor perusahaan.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900 gap-1.5 px-3 py-1 shrink-0 border-slate-200 dark:border-zinc-800">
                        <MapPin className="h-3.5 w-3.5" />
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
                    placeholder="Cari cabang..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                />
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Nama Cabang</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                            <TableHead className="text-right font-semibold text-muted-foreground">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                                    <MapPin className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">
                                        {search ? "Tidak ada cabang yang cocok." : "Belum ada cabang."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((item) => (
                                <TableRow key={item.name} className={`hover:bg-muted/50 transition-colors ${item.custom_disabled ? "opacity-50" : ""}`}>
                                    <TableCell className="font-medium text-foreground">{item.branch || item.name}</TableCell>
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
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl text-card-foreground">
                            {editingItem ? "Ubah Cabang" : "Tambah Cabang"}
                        </DialogTitle>
                        <DialogDescription>
                            {editingItem
                                ? "Perbarui nama cabang perusahaan."
                                : "Masukkan nama cabang/lokasi kantor baru."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5 py-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">
                                Nama Cabang <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                value={branchName}
                                onChange={(e) => setBranchName(e.target.value)}
                                placeholder="Contoh: Kantor Pusat Jakarta"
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
                        <AlertDialogTitle>Nonaktifkan Cabang?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Cabang <strong>{disableTarget?.branch || disableTarget?.name}</strong> akan dinonaktifkan.
                            Cabang yang masih digunakan oleh karyawan aktif tidak dapat dinonaktifkan.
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
