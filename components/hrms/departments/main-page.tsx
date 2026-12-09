"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Building2, Trash2, Pencil, Loader2 } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { 
    fetchDepartments, 
    createDepartment, 
    updateDepartment,
    deleteDepartment, 
    fetchCompanies, 
    fetchERPUsers 
} from "@/lib/api-hrms";
import { cn } from "@/lib/utils";

export default function MainPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingDept, setEditingDept] = useState<any | null>(null);

    const [formName, setFormName] = useState("");
    const [formCompany, setFormCompany] = useState("");
    const [formHead, setFormHead] = useState("none");
    const [formParent, setFormParent] = useState("All Departments");
    const [errors, setErrors] = useState<{ name?: string; company?: string }>({});

    const { data: departments = [], isLoading } = useQuery({
        queryKey: ["departments"],
        queryFn: () => fetchDepartments({ include_disabled: 1 }),
    });

    const { data: companies = [] } = useQuery({
        queryKey: ["companies"],
        queryFn: () => fetchCompanies(),
    });

    const { data: users = [] } = useQuery({
        queryKey: ["erp-users"],
        queryFn: () => fetchERPUsers(),
    });

    // Parent Department in ERP is strictly filtered by: "Is Group is enabled" (only All Departments is group by default)
    const parentDepartmentOptions = useMemo(() => {
        const groups = departments.filter((d: any) =>
            !d.disabled &&
            !d.custom_disabled &&
            (d.is_group === 1 ||
                d.is_group === true ||
                d.is_group === "1" ||
                (d.department_name || d.name || "").trim().toLowerCase() === "all departments")
        );
        if (groups.length > 0) return groups;
        return [{ name: "All Departments", department_name: "All Departments" }];
    }, [departments]);

    const saveMutation = useMutation({
        mutationFn: async () => {
            const newErrors: { name?: string; company?: string } = {};
            if (!formName.trim()) newErrors.name = "Nama departemen wajib diisi.";
            if (!formCompany.trim()) newErrors.company = "Perusahaan wajib dipilih.";

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                throw new Error("Mohon lengkapi kolom yang wajib diisi.");
            }
            setErrors({});

            const payload: any = {
                department_name: formName.trim(),
                company: formCompany,
                parent_department: formParent && formParent !== "none" ? formParent : undefined,
                custom_department_head: formHead && formHead !== "none" ? formHead : undefined,
                department_head: formHead && formHead !== "none" ? formHead : undefined,
            };

            if (editingDept) {
                return await updateDepartment({
                    name: editingDept.name,
                    ...payload,
                });
            }
            return await createDepartment(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["departments"] });
            setIsDialogOpen(false);
            setEditingDept(null);
            setFormName("");
            setFormCompany("");
            setFormHead("none");
            setFormParent("All Departments");
            setErrors({});
            toast.success(editingDept ? "Departemen berhasil diperbarui" : "Departemen berhasil dibuat");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const deleteMutation = useMutation({
        mutationFn: deleteDepartment,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["departments"] });
            toast.success("Departemen berhasil dinonaktifkan");
        },
        onError: (err: Error) => toast.error(err.message),
    });

    const handleOpenCreate = () => {
        setEditingDept(null);
        setFormName("");
        const defaultCompany = companies.length > 0 
            ? (companies[0].name || companies[0].company_name) 
            : "Tech Mayantara Asia (Demo)";
        setFormCompany(defaultCompany);
        setFormHead("none");
        setFormParent("All Departments");
        setErrors({});
        setIsDialogOpen(true);
    };

    const handleOpenEdit = (dept: any) => {
        setEditingDept(dept);
        setFormName(dept.department_name || dept.name || "");
        setFormCompany(dept.company || (companies.length > 0 ? (companies[0].name || companies[0].company_name) : ""));
        setFormHead(dept.custom_department_head || dept.department_head || "none");
        setFormParent(dept.parent_department || "none");
        setErrors({});
        setIsDialogOpen(true);
    };

    const filtered = departments.filter((d: any) =>
        (d.department_name || d.name || "").toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="w-full pb-12">
            <div className="mb-6">
                <div className="flex items-center gap-3 mb-1">
                    <Building2 className="h-6 w-6 text-[#CD4849]" />
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 uppercase">Departemen</h1>
                </div>
                <p className="text-slate-500 dark:text-zinc-400 text-sm">Kelola data departemen organisasi Anda.</p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Cari departemen..."
                        className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <Button onClick={handleOpenCreate} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm gap-2">
                    <Plus className="h-4 w-4" /> Tambah Departemen
                </Button>
            </div>

            {/* Dialog Form Tambah / Edit Departemen */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>{editingDept ? "Edit Departemen" : "Tambah Departemen Baru"}</DialogTitle>
                        <DialogDescription>
                            {editingDept ? "Perbarui informasi departemen dan kepala departemen." : "Masukkan detail departemen baru."}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} noValidate>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="department-name" className="text-zinc-700 dark:text-zinc-200">
                                    Nama Departemen <span className="text-red-500 font-bold ml-0.5">*</span>
                                </Label>
                                <Input 
                                    id="department-name"
                                    name="department-name"
                                    placeholder="Contoh: IT Development" 
                                    value={formName} 
                                    required
                                    aria-required="true"
                                    aria-invalid={!!errors.name}
                                    onChange={(e) => {
                                        setFormName(e.target.value);
                                        if (errors.name && e.target.value.trim()) setErrors(prev => ({ ...prev, name: undefined }));
                                    }} 
                                    onBlur={() => {
                                        if (!formName.trim()) setErrors(prev => ({ ...prev, name: "Nama departemen wajib diisi." }));
                                    }}
                                    className={cn(
                                        "bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800",
                                        errors.name && "border-red-500 focus-visible:ring-red-500 ring-1 ring-red-500"
                                    )}
                                />
                                {errors.name && (
                                    <p className="text-xs text-red-500 font-medium mt-1">{errors.name}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="department-company" className="text-zinc-700 dark:text-zinc-200">
                                    Perusahaan <span className="text-red-500 font-bold ml-0.5">*</span>
                                </Label>
                                <Select value={formCompany} onValueChange={(val) => {
                                    setFormCompany(val);
                                    if (errors.company) setErrors(prev => ({ ...prev, company: undefined }));
                                }}>
                                    <SelectTrigger id="department-company" className={cn(
                                        "bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800",
                                        errors.company && "border-red-500 ring-1 ring-red-500"
                                    )}>
                                        <SelectValue placeholder="Pilih perusahaan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {companies.map((c: any) => (
                                            <SelectItem key={c.name} value={c.name}>{c.company_name || c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.company && (
                                    <p className="text-xs text-red-500 font-medium mt-1">{errors.company}</p>
                                )}
                            </div>

                            {/* Department Head (Link ke User di ERP) */}
                            <div className="space-y-2">
                                <Label className="text-zinc-700 dark:text-zinc-200">Department Head</Label>
                                <Select value={formHead} onValueChange={setFormHead}>
                                    <SelectTrigger className="bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800">
                                        <SelectValue placeholder="Pilih Department Head (opsional)" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-64">
                                        <SelectItem value="none">Tanpa Department Head</SelectItem>
                                        {users.map((u: any) => (
                                            <SelectItem key={u.name} value={u.name}>
                                                <div className="flex flex-col text-left py-0.5">
                                                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">{u.name}</span>
                                                    {u.full_name && u.full_name !== u.name && (
                                                        <span className="text-xs text-zinc-500 dark:text-zinc-400">{u.full_name}</span>
                                                    )}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Parent Department */}
                            <div className="space-y-2">
                                <Label className="text-zinc-700 dark:text-zinc-200">Parent Department (Opsional)</Label>
                                <Select value={formParent} onValueChange={setFormParent}>
                                    <SelectTrigger className="bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800">
                                        <SelectValue placeholder="Pilih parent (opsional)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Tanpa Parent</SelectItem>
                                        {parentDepartmentOptions.map((d: any) => (
                                            <SelectItem key={d.name} value={d.name}>
                                                {d.department_name || d.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                            <Button 
                                type="submit"
                                className="bg-[#CD4849] hover:bg-[#B13540] text-white" 
                                disabled={saveMutation.isPending}
                            >
                                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50 dark:bg-zinc-900/50">
                            <TableHead className="font-semibold">Nama Departemen</TableHead>
                            <TableHead className="font-semibold">Perusahaan</TableHead>
                            <TableHead className="font-semibold">Department Head</TableHead>
                            <TableHead className="font-semibold">Parent</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                            <TableHead className="font-semibold text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-14 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                                    {search ? "Tidak ada departemen yang cocok dengan pencarian." : "Belum ada data departemen."}
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((dept: any) => (
                                <TableRow key={dept.name} className="hover:bg-slate-50 dark:bg-zinc-900/50">
                                    <TableCell className="font-medium text-zinc-900 dark:text-zinc-100">{dept.department_name || dept.name}</TableCell>
                                    <TableCell className="text-slate-600 dark:text-zinc-300">{dept.company || "-"}</TableCell>
                                    <TableCell className="text-slate-600 dark:text-zinc-300">
                                        {dept.custom_department_head || dept.department_head ? (
                                            <span className="inline-flex items-center text-xs font-medium text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800/80 px-2 py-1 rounded">
                                                {dept.custom_department_head || dept.department_head}
                                            </span>
                                        ) : (
                                            "-"
                                        )}
                                    </TableCell>
                                    <TableCell className="text-slate-600 dark:text-zinc-300">{dept.parent_department || "-"}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={dept.disabled || dept.custom_disabled
                                            ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900"
                                            : "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900"
                                        }>
                                            {dept.disabled || dept.custom_disabled ? "Nonaktif" : "Aktif"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-8 w-8 text-slate-400 hover:text-blue-600"
                                                onClick={() => handleOpenEdit(dept)}
                                                title="Edit Departemen"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            {!dept.disabled && !dept.custom_disabled && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-500" title="Nonaktifkan Departemen">
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Nonaktifkan Departemen</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Apakah Anda yakin ingin menonaktifkan departemen <strong>{dept.department_name || dept.name}</strong>?
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Batal</AlertDialogCancel>
                                                            <AlertDialogAction
                                                                className="bg-red-600 hover:bg-red-700 text-white"
                                                                onClick={() => deleteMutation.mutate(dept.name)}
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
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
