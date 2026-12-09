"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Ban, Search, Users } from "lucide-react";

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
    fetchEmployeeGroups,
    createEmployeeGroup,
    deleteEmployeeGroup,
    type EmployeeGroup,
} from "@/lib/api-hrms";

export function EmployeeGroupTab() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [disableTarget, setDisableTarget] = useState<EmployeeGroup | null>(null);
    const [groupName, setGroupName] = useState("");

    const { data: groups, isLoading } = useQuery({
        queryKey: ["employee-groups", { include_disabled: 1 }],
        queryFn: () => fetchEmployeeGroups({ include_disabled: 1 }),
    });

    const createMutation = useMutation({
        mutationFn: (name: string) => createEmployeeGroup({ employee_group_name: name }),
        onSuccess: () => {
            toast.success("Grup karyawan berhasil ditambahkan");
            queryClient.invalidateQueries({ queryKey: ["employee-groups"] });
            closeDialog();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal membuat grup karyawan");
        },
    });

    const disableMutation = useMutation({
        mutationFn: (name: string) => deleteEmployeeGroup(name),
        onSuccess: () => {
            toast.success("Grup karyawan berhasil dinonaktifkan");
            queryClient.invalidateQueries({ queryKey: ["employee-groups"] });
            setDisableTarget(null);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan grup karyawan");
            setDisableTarget(null);
        },
    });

    const openCreateDialog = () => {
        setGroupName("");
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setGroupName("");
    };

    const handleSave = () => {
        if (!groupName.trim()) {
            toast.error("Nama grup wajib diisi");
            return;
        }
        createMutation.mutate(groupName.trim());
    };

    const filtered = groups?.filter((g) =>
        (g.employee_group_name || g.name).toLowerCase().includes(search.toLowerCase())
    ) || [];

    const activeCount = groups?.filter((g) => !g.custom_disabled).length || 0;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-card-foreground">Grup Karyawan</h2>
                    <p className="text-sm text-muted-foreground">Kelola pengelompokan karyawan untuk kebijakan dan penugasan.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900 gap-1.5 px-3 py-1 shrink-0 border-slate-200 dark:border-zinc-800">
                        <Users className="h-3.5 w-3.5" />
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
                    placeholder="Cari grup karyawan..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                />
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Nama Grup</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Jumlah Anggota</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                            <TableHead className="text-right font-semibold text-muted-foreground">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                                    <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">
                                        {search ? "Tidak ada grup yang cocok." : "Belum ada grup karyawan."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((item) => {
                                const memberCount = item.member_count ?? (Array.isArray(item.employee_list) ? item.employee_list.length : 0);
                                return (
                                    <TableRow key={item.name} className={`hover:bg-muted/50 transition-colors ${item.custom_disabled ? "opacity-50" : ""}`}>
                                        <TableCell className="font-medium text-foreground">{item.employee_group_name || item.name}</TableCell>
                                        <TableCell>
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800/70 px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-700">
                                                <Users className="h-3 w-3 text-zinc-500" />
                                                {memberCount} Anggota
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            {item.custom_disabled ? (
                                                <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-200">Nonaktif</Badge>
                                            ) : (
                                                <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200">Aktif</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right space-x-1">
                                            {!item.custom_disabled && (
                                                <Button variant="ghost" size="icon" onClick={() => setDisableTarget(item)} className="hover:bg-red-50 text-red-600" title="Nonaktifkan">
                                                    <Ban className="h-4 w-4" />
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

            {/* Create Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setIsDialogOpen(true); }}>
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl text-card-foreground">Tambah Grup Karyawan</DialogTitle>
                        <DialogDescription>
                            Buat grup baru untuk pengelompokan karyawan. Anggota dapat diatur setelah grup dibuat.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5 py-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-muted-foreground">
                                Nama Grup <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                placeholder="Contoh: Tim Proyek Alpha"
                                className="focus-visible:ring-[#CD4849]/30"
                            />
                            <p className="text-xs text-muted-foreground">
                                Nama grup tidak dapat diubah setelah dibuat.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={closeDialog} className="hover:bg-muted">Batal</Button>
                        <Button onClick={handleSave} disabled={createMutation.isPending} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm">
                            {createMutation.isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disable Confirmation */}
            <AlertDialog open={!!disableTarget} onOpenChange={(open) => { if (!open) setDisableTarget(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Nonaktifkan Grup Karyawan?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Grup <strong>{disableTarget?.employee_group_name || disableTarget?.name}</strong> akan dinonaktifkan.
                            Grup yang masih memiliki anggota harus dikosongkan terlebih dahulu sebelum dinonaktifkan.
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
