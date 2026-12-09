"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { fetchLeavePolicies, createLeavePolicy, updateLeavePolicy, deleteLeavePolicy, fetchLeaveTypes } from "@/lib/api-hrms";
import { Badge } from "@/components/ui/badge";

export function LeavePoliciesTab() {
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingPolicy, setEditingPolicy] = useState<any>(null);

    const [form, setForm] = useState({
        name: "",
        leave_type: "",
        entitlement: 0,
        accrual: "Monthly",
        carry_forward: false,
        max_carry_forward: 0,
        notice_period: 0,
        max_consecutive_days: 0,
        assignment: "Company"
    });

    const { data: leavePolicies, isLoading: policiesLoading } = useQuery({
        queryKey: ["leave-policies"],
        queryFn: () => fetchLeavePolicies(),
    });

    const { data: leaveTypes, isLoading: typesLoading } = useQuery({
        queryKey: ["leave-types"],
        queryFn: () => fetchLeaveTypes(),
    });

    const saveMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (editingPolicy) {
                return await updateLeavePolicy(editingPolicy.name, payload);
            }
            return await createLeavePolicy(payload);
        },
        onSuccess: () => {
            toast.success("Kebijakan cuti berhasil disimpan");
            queryClient.invalidateQueries({ queryKey: ["leave-policies"] });
            setIsDialogOpen(false);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan kebijakan cuti");
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (name: string) => {
            return await deleteLeavePolicy(name);
        },
        onSuccess: () => {
            toast.success("Kebijakan cuti berhasil dihapus");
            queryClient.invalidateQueries({ queryKey: ["leave-policies"] });
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menghapus kebijakan cuti");
        },
    });

    const openCreateDialog = () => {
        setEditingPolicy(null);
        setForm({
            name: "",
            leave_type: leaveTypes?.[0]?.name || "",
            entitlement: 12,
            accrual: "Monthly",
            carry_forward: false,
            max_carry_forward: 0,
            notice_period: 0,
            max_consecutive_days: 0,
            assignment: "Company"
        });
        setIsDialogOpen(true);
    };

    const openEditDialog = async (policy: any) => {
        setEditingPolicy(policy);
        try {
            const { fetchLeavePolicyDetail } = await import('@/lib/api-hrms');
            const detail = await fetchLeavePolicyDetail(policy.name);
            
            // Extract from leave_policy_details child table (taking the first one for simplicity since form only supports one currently)
            const detailRow = detail.leave_policy_details?.[0] || {};
            
            setForm({
                name: detail.title || policy.title || policy.name,
                leave_type: detailRow.leave_type || "",
                entitlement: detailRow.annual_allocation || 0,
                accrual: detailRow.custom_accrual || "Monthly",
                carry_forward: Boolean(detailRow.custom_carry_forward),
                max_carry_forward: detailRow.custom_max_carry_forward || 0,
                notice_period: detailRow.custom_notice_period || 0,
                max_consecutive_days: detailRow.custom_max_consecutive_days || 0,
                assignment: detailRow.custom_assignment || "Company"
            });
        } catch (error) {
            console.error("Failed to fetch policy details", error);
            // Fallback to whatever is in policy (which might just be title)
            setForm({
                name: policy.title || policy.name,
                leave_type: policy.leave_type || "",
                entitlement: policy.entitlement || 0,
                accrual: policy.accrual || "Monthly",
                carry_forward: Boolean(policy.carry_forward),
                max_carry_forward: policy.max_carry_forward || 0,
                notice_period: policy.notice_period || 0,
                max_consecutive_days: policy.max_consecutive_days || 0,
                assignment: policy.assignment || "Company"
            });
        }
        setIsDialogOpen(true);
    };

    const handleSave = () => {
        if (!form.leave_type) {
            toast.error("Silakan pilih Tipe Cuti");
            return;
        }
        
        // Transform form data to match Frappe's Leave Policy structure
        // Frappe expects: title, and leave_policy_details (JSON string)
        const payload = {
            title: form.name || `Kebijakan ${form.leave_type} - ${form.entitlement} Hari`,
            leave_policy_details: JSON.stringify([{
                leave_type: form.leave_type,
                annual_allocation: form.entitlement,
                // These other fields are not standard Frappe Leave Policy Details, 
                // but if we have custom fields in Frappe we can map them here. 
                // We'll pass them in case they are custom fields in the child table.
                custom_accrual: form.accrual,
                custom_carry_forward: form.carry_forward ? 1 : 0,
                custom_max_carry_forward: form.max_carry_forward,
                custom_notice_period: form.notice_period,
                custom_max_consecutive_days: form.max_consecutive_days,
                custom_assignment: form.assignment
            }])
        };

        saveMutation.mutate(payload);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Kebijakan Cuti (Leave Policy)</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Atur aturan entitlement, accrual, dan ketentuan lainnya untuk setiap tipe cuti.</p>
                </div>
                <Button onClick={openCreateDialog} className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-md">
                    <Plus className="h-4 w-4" /> Tambah Kebijakan
                </Button>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-zinc-50 dark:bg-zinc-900/50">
                        <TableRow className="border-b border-zinc-200 dark:border-zinc-800">
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Nama Kebijakan</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">ID</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Tipe Cuti</TableHead>
                            <TableHead className="font-semibold text-zinc-700 dark:text-zinc-200">Hak Cuti (Entitlement)</TableHead>
                            <TableHead className="text-right font-semibold text-zinc-700 dark:text-zinc-200">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {policiesLoading ? (
                            <TableRow>
                                <TableCell colSpan={5}>
                                    <Skeleton className="h-10 w-full" />
                                </TableCell>
                            </TableRow>
                        ) : leavePolicies?.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-zinc-500 dark:text-zinc-400">
                                    Belum ada kebijakan cuti.
                                </TableCell>
                            </TableRow>
                        ) : (
                            leavePolicies?.map((policy: any) => (
                                <TableRow key={policy.name} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors border-b border-zinc-100 dark:border-zinc-800/80">
                                    <TableCell className="font-medium text-zinc-900 dark:text-zinc-100">{policy.title || policy.name}</TableCell>
                                    <TableCell className="text-zinc-500 dark:text-zinc-400 text-xs">{policy.name}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700">
                                            {policy.leave_type || "N/A"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-zinc-600 dark:text-zinc-300">{policy.entitlement ? `${policy.entitlement} hari/tahun` : "N/A"}</TableCell>
                                    <TableCell className="text-right space-x-1">
                                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(policy)} className="hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(policy.name)} disabled={deleteMutation.isPending} className="hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400">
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
                <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-xl text-zinc-900 dark:text-zinc-100">{editingPolicy ? "Ubah Kebijakan Cuti" : "Tambah Kebijakan Cuti"}</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 py-4">
                        <div className="space-y-2 col-span-full">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Nama Kebijakan (Opsional)</Label>
                            <Input 
                                value={form.name} 
                                onChange={(e) => setForm({...form, name: e.target.value})}
                                disabled={!!editingPolicy}
                                placeholder="Contoh: Kebijakan Cuti Tahunan 2026"
                                className="focus-visible:ring-indigo-500"
                            />
                            <p className="text-xs text-muted-foreground">Biarkan kosong untuk penamaan otomatis.</p>
                        </div>
                        
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Tipe Cuti <span className="text-red-500">*</span></Label>
                            <Select 
                                disabled={typesLoading || !!editingPolicy}
                                value={form.leave_type} 
                                onValueChange={(val) => setForm({...form, leave_type: val})}
                            >
                                <SelectTrigger className="focus:ring-indigo-500">
                                    <SelectValue placeholder="Pilih Tipe Cuti" />
                                </SelectTrigger>
                                <SelectContent>
                                    {leaveTypes?.map((lt: any) => (
                                        <SelectItem key={lt.name} value={lt.name}>{lt.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Tingkat Penugasan (Assignment)</Label>
                            <Select 
                                value={form.assignment} 
                                onValueChange={(val) => setForm({...form, assignment: val})}
                            >
                                <SelectTrigger className="focus:ring-indigo-500">
                                    <SelectValue placeholder="Pilih Assignment" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Company">Company (Seluruh Perusahaan)</SelectItem>
                                    <SelectItem value="Business Unit">Business Unit</SelectItem>
                                    <SelectItem value="Department">Department</SelectItem>
                                    <SelectItem value="Employee Group">Employee Group</SelectItem>
                                    <SelectItem value="Employee">Employee (Individu)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Hak Cuti (Entitlement) / Tahun</Label>
                            <div className="relative">
                                <Input 
                                    type="number"
                                    min={0}
                                    value={form.entitlement} 
                                    onChange={(e) => setForm({...form, entitlement: parseInt(e.target.value) || 0})}
                                    className="focus-visible:ring-indigo-500 pr-12"
                                />
                                <span className="absolute right-3 top-2.5 text-sm text-zinc-500 dark:text-zinc-400">Hari</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Metode Accrual</Label>
                            <Select 
                                value={form.accrual} 
                                onValueChange={(val) => setForm({...form, accrual: val})}
                            >
                                <SelectTrigger className="focus:ring-indigo-500">
                                    <SelectValue placeholder="Pilih Accrual" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Yearly">Tahunan (Diberikan di Awal Tahun)</SelectItem>
                                    <SelectItem value="Monthly">Bulanan (Proporsional per Bulan)</SelectItem>
                                    <SelectItem value="None">Tidak Ada Accrual</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="col-span-full py-2 border-y border-zinc-100 dark:border-zinc-800/50 flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Sisa Cuti Bisa Diakumulasi (Carry Forward)</Label>
                                <p className="text-xs text-muted-foreground">Sisa cuti tahun ini ditambahkan ke tahun depan.</p>
                            </div>
                            <Switch 
                                checked={form.carry_forward}
                                onCheckedChange={(c) => setForm({...form, carry_forward: c})}
                                className="data-[state=checked]:bg-[#CD4849]"
                            />
                        </div>

                        {form.carry_forward && (
                            <div className="space-y-2 col-span-full md:col-span-1">
                                <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Maksimal Sisa Cuti Diakumulasi</Label>
                                <div className="relative">
                                    <Input 
                                        type="number"
                                        min={0}
                                        value={form.max_carry_forward} 
                                        onChange={(e) => setForm({...form, max_carry_forward: parseInt(e.target.value) || 0})}
                                        className="focus-visible:ring-indigo-500 pr-12"
                                    />
                                    <span className="absolute right-3 top-2.5 text-sm text-zinc-500 dark:text-zinc-400">Hari</span>
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Waktu Pemberitahuan (Notice Period)</Label>
                            <div className="relative">
                                <Input 
                                    type="number"
                                    min={0}
                                    value={form.notice_period} 
                                    onChange={(e) => setForm({...form, notice_period: parseInt(e.target.value) || 0})}
                                    className="focus-visible:ring-indigo-500 pr-12"
                                />
                                <span className="absolute right-3 top-2.5 text-sm text-zinc-500 dark:text-zinc-400">Hari</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground">Berapa hari sebelum cuti karyawan harus mengajukan?</p>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Maks. Cuti Berurutan (Consecutive)</Label>
                            <div className="relative">
                                <Input 
                                    type="number"
                                    min={0}
                                    value={form.max_consecutive_days} 
                                    onChange={(e) => setForm({...form, max_consecutive_days: parseInt(e.target.value) || 0})}
                                    className="focus-visible:ring-indigo-500 pr-12"
                                />
                                <span className="absolute right-3 top-2.5 text-sm text-zinc-500 dark:text-zinc-400">Hari</span>
                            </div>
                        </div>

                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="hover:bg-slate-100">Batal</Button>
                        <Button onClick={handleSave} disabled={saveMutation.isPending} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm">
                            {saveMutation.isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
