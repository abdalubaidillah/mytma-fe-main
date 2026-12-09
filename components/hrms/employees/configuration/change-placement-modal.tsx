"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRightLeft } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { fetchDepartments, fetchBranches, fetchDesignations, updateEmployee } from "@/lib/api-hrms";
import { useQuery } from "@tanstack/react-query";

export function ChangePlacementModal({ employee }: { employee: any }) {
    const [open, setOpen] = useState(false);
    const queryClient = useQueryClient();

    const [form, setForm] = useState({
        department: employee.department || "",
        branch: employee.branch || "",
        designation: employee.designation || "",
    });

    const deps = useQuery({ queryKey: ["departments"], queryFn: () => fetchDepartments() });
    const branches = useQuery({ queryKey: ["branches"], queryFn: () => fetchBranches() });
    const designations = useQuery({ queryKey: ["designations"], queryFn: () => fetchDesignations() });

    const mutation = useMutation({
        mutationFn: async () => {
            const payload: any = { department: form.department, branch: form.branch, designation: form.designation };
            return await updateEmployee(employee.name, payload);
        },
        onSuccess: async (data, variables) => {
            toast.success("Penempatan karyawan berhasil diubah!");
            queryClient.setQueryData(["employees-list"], (old: any) => {
                if (!old) return old;
                return old.map((emp: any) => {
                    if (emp.name === employee.name) {
                        return { 
                            ...emp, 
                            department: form.department, 
                            branch: form.branch, 
                            designation: form.designation 
                        };
                    }
                    return emp;
                });
            });
            
            setOpen(false);
        },
        onError: (error: Error) => {
            toast.error(`Gagal: ${error.message}`);
        },
    });

    return (
        <Dialog open={open} onOpenChange={(val) => {
            setOpen(val);
            if (!val) {
                setForm({
                    department: employee.department || "",
                    branch: employee.branch || "",
                    designation: employee.designation || "",
                });
            }
        }}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1.5 font-medium text-zinc-600 dark:text-zinc-300">
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    Ubah Penempatan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Ubah Penempatan Karyawan</DialogTitle>
                    <DialogDescription>
                        Ubah departemen, cabang, atau jabatan untuk <b>{employee.employee_name}</b>.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label>Departemen</Label>
                        <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
                            <SelectTrigger><SelectValue placeholder="Pilih Departemen" /></SelectTrigger>
                            <SelectContent>
                                {deps.data?.map(d => (
                                    <SelectItem key={d.name} value={d.name}>{d.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Cabang</Label>
                        <Select value={form.branch} onValueChange={(v) => setForm({ ...form, branch: v })}>
                            <SelectTrigger><SelectValue placeholder="Pilih Cabang" /></SelectTrigger>
                            <SelectContent>
                                {branches.data?.map(b => (
                                    <SelectItem key={b.name} value={b.name}>{b.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Jabatan (Tipe)</Label>
                        <Select value={form.designation} onValueChange={(v) => setForm({ ...form, designation: v })}>
                            <SelectTrigger><SelectValue placeholder="Pilih Jabatan" /></SelectTrigger>
                            <SelectContent>
                                {designations.data?.map(d => (
                                    <SelectItem key={d.name} value={d.name}>{d.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Batal
                    </Button>
                    <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending} className="bg-red-600 hover:bg-red-700 text-white">
                        {mutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
