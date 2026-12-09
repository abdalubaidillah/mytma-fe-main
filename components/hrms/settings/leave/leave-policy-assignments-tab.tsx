"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    DialogDescription,
} from "@/components/ui/dialog";
import { Combobox } from "@/components/ui/combobox";
import { fetchLeavePolicyAssignments, assignLeavePolicy, unassignLeavePolicy, fetchLeavePolicies, fetchEmployees } from "@/lib/api-hrms";
import { Badge } from "@/components/ui/badge";

export function LeavePolicyAssignmentsTab() {
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const [form, setForm] = useState({
        employee_id: "",
        leave_policy: "",
        effective_from: new Date().toISOString().split("T")[0],
        effective_to: new Date(new Date().getFullYear(), 11, 31).toISOString().split("T")[0],
    });

    const { data: assignments, isLoading } = useQuery({
        queryKey: ["leave-policy-assignments"],
        queryFn: () => fetchLeavePolicyAssignments({ limit: 100 }),
    });

    const { data: policies } = useQuery({
        queryKey: ["leave-policies"],
        queryFn: () => fetchLeavePolicies(),
    });

    const { data: employees } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
    });

    const assignMutation = useMutation({
        mutationFn: async () => {
            return await assignLeavePolicy({
                employee_ids: JSON.stringify([form.employee_id]),
                leave_policy: form.leave_policy,
                effective_from: form.effective_from,
                effective_to: form.effective_to,
            });
        },
        onSuccess: (data: any) => {
            console.log("Assign Response:", data);
            
            const created = data?.message?.created || data?.created || 0;
            const requested = data?.message?.requested || data?.requested || 1;
            
            if (created < requested) {
                toast.warning(`Sebagian atau semua assignment gagal dibuat (${created}/${requested}). Cek periode atau duplikasi.`);
            } else {
                toast.success("Leave Policy Assignment berhasil dibuat");
            }
            
            setIsDialogOpen(false);
            setForm({
                employee_id: "",
                leave_policy: "",
                effective_from: new Date().toISOString().split("T")[0],
                effective_to: new Date(new Date().getFullYear(), 11, 31).toISOString().split("T")[0],
            });
            queryClient.invalidateQueries({ queryKey: ["leave-policy-assignments"] });
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal membuat assignment");
        },
    });

    const unassignMutation = useMutation({
        mutationFn: async (name: string) => await unassignLeavePolicy(name),
        onSuccess: () => {
            toast.success("Assignment dibatalkan");
            queryClient.invalidateQueries({ queryKey: ["leave-policy-assignments"] });
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal membatalkan assignment");
        },
    });

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Penerapan Kebijakan Cuti (Leave Policy Assignment)</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Terapkan kebijakan cuti kepada karyawan tertentu untuk suatu periode.</p>
                </div>
                <Button onClick={() => setIsDialogOpen(true)} className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-md">
                    <Plus className="h-4 w-4" /> Terapkan Kebijakan
                </Button>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-zinc-50 dark:bg-zinc-900/50">
                        <TableRow className="border-b border-zinc-200 dark:border-zinc-800">
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Karyawan</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Kebijakan (Policy)</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Periode Berlaku</TableHead>
                            <TableHead className="text-right font-semibold text-zinc-700 dark:text-zinc-200">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8">
                                    <Skeleton className="h-8 w-1/2 mx-auto" />
                                </TableCell>
                            </TableRow>
                        ) : !Array.isArray(assignments) || assignments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-zinc-500 dark:text-zinc-400">
                                    Belum ada penerapan kebijakan cuti.
                                </TableCell>
                            </TableRow>
                        ) : (
                            assignments.map((item: any) => (
                                <TableRow key={item.name} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors border-b border-zinc-100 dark:border-zinc-800/80">
                                    <TableCell>
                                        <div className="font-medium text-zinc-900 dark:text-zinc-100">{item.employee_name}</div>
                                        <div className="text-xs text-zinc-500 dark:text-zinc-400">{item.employee}</div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700">
                                            {item.leave_policy}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-zinc-600 dark:text-zinc-300">
                                        <div className="text-sm">{item.effective_from} s.d. {item.effective_to}</div>
                                    </TableCell>
                                    <TableCell className="text-right space-x-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                                            onClick={() => {
                                                if (confirm("Batalkan assignment ini? (Status akan menjadi Cancelled)")) {
                                                    unassignMutation.mutate(item.name);
                                                }
                                            }}
                                            disabled={unassignMutation.isPending}
                                            title="Batalkan Assignment"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Terapkan Kebijakan Cuti</DialogTitle>
                        <DialogDescription>
                            Berikan kebijakan cuti (beserta alokasinya secara otomatis jika diatur) ke seorang karyawan.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label>Karyawan</Label>
                            <Combobox
                                value={form.employee_id}
                                onChange={(v) => setForm({ ...form, employee_id: (v as string) || "" })}
                                placeholder="Pilih Karyawan"
                                searchPlaceholder="Cari nama atau ID karyawan..."
                                emptyMessage="Karyawan tidak ditemukan."
                                options={employees?.map((emp: any) => ({
                                    label: `${emp.employee_name} (${emp.name})`,
                                    value: emp.name,
                                })) || []}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Kebijakan Cuti</Label>
                            <Combobox
                                value={form.leave_policy}
                                onChange={(v) => setForm({ ...form, leave_policy: (v as string) || "" })}
                                placeholder="Pilih Kebijakan"
                                searchPlaceholder="Cari kebijakan..."
                                emptyMessage="Kebijakan tidak ditemukan."
                                options={policies?.filter((p: any) => !p.disabled).map((pol: any) => ({
                                    label: pol.title || pol.name,
                                    value: pol.name,
                                })) || []}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Dari Tanggal</Label>
                                <Input
                                    type="date"
                                    value={form.effective_from}
                                    onChange={(e) => setForm({ ...form, effective_from: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Sampai Tanggal</Label>
                                <Input
                                    type="date"
                                    value={form.effective_to}
                                    onChange={(e) => setForm({ ...form, effective_to: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                        <Button 
                            onClick={() => assignMutation.mutate()} 
                            disabled={assignMutation.isPending || !form.employee_id || !form.leave_policy}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            {assignMutation.isPending ? "Menyimpan..." : "Terapkan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
