"use client";

import { useState, useMemo } from "react";
import { Search, Download, ArrowRightLeft, Loader2, MoreHorizontal, Edit, Trash2, Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import {
    fetchLeaveAllocations,
    fetchLeaveTypes,
    fetchEmployees,
    fetchAllLeaveBalances,
    fetchLeaveApplications,
    type LeaveBalanceEntry,
} from "@/lib/api-hrms";
import { LeaveAllocationModal } from "./leave-allocation-modal";
import { EditAllocationModal } from "./edit-allocation-modal";
import { AdjustAllocationModal } from "./adjust-allocation-modal";
import { DeleteAllocationModal } from "./delete-allocation-modal";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function LeaveAllocationPage() {
    const [search, setSearch] = useState("");
    const [yearFilter, setYearFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("all");
    
    const [selectedEdit, setSelectedEdit] = useState<any>(null);
    const [selectedAdjust, setSelectedAdjust] = useState<any>(null);
    const [selectedDelete, setSelectedDelete] = useState<any>(null);
    
    const { data: allocationsRes, isLoading: isLoadingAllocations } = useQuery({
        queryKey: ["leave-allocations-list"],
        queryFn: () => fetchLeaveAllocations({ limit: 999 }),
    });

    const { data: leaveTypes } = useQuery({
        queryKey: ["leave-types"],
        queryFn: () => fetchLeaveTypes(),
        staleTime: 10 * 60 * 1000,
    });

    // Fetch employee balances to sync real-time used and remaining balance
    const { data: employees } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
        staleTime: 5 * 60 * 1000,
    });

    const { data: allBalances, isLoading: isLoadingBalances } = useQuery({
        queryKey: ["leave-balances-all", employees?.map((e) => e.name).join(",")],
        queryFn: () => fetchAllLeaveBalances(employees || []),
        enabled: !!employees && employees.length > 0,
        staleTime: 5 * 60 * 1000,
    });

    // Fetch leave applications to sync pending & approved usage with approval center
    const { data: allLeaveAppsRes } = useQuery({
        queryKey: ["all-leave-apps-for-allocation"],
        queryFn: () => fetchLeaveApplications({ pageSize: 1000 }),
        staleTime: 5 * 60 * 1000,
    });

    const isLoading = isLoadingAllocations;

    const balanceMap = useMemo(() => {
        if (!allBalances) return new Map<string, LeaveBalanceEntry>();
        const map = new Map<string, LeaveBalanceEntry>();
        for (const item of allBalances) {
            for (const bal of item.balances) {
                map.set(`${item.employee.name}_${bal.leave_type}`.toLowerCase(), bal);
            }
        }
        return map;
    }, [allBalances]);

    const appsSummaryMap = useMemo(() => {
        const map = new Map<string, { approvedDays: number; pendingDays: number }>();
        for (const app of allLeaveAppsRes?.data || []) {
            const emp = app.employee || app.employee_id;
            const type = (app.leave_type || "").trim().toLowerCase();
            if (!emp || !type) continue;
            const key = `${emp}_${type}`.toLowerCase();
            const prev = map.get(key) || { approvedDays: 0, pendingDays: 0 };
            const days = Number(app.total_leave_days) || 1;
            const status = (app.status || "").toLowerCase();
            if (status === "approved" || status === "disetujui" || app.docstatus === 1) {
                prev.approvedDays += days;
            } else if (status === "open" || status === "pending" || status === "menunggu" || (!status && app.docstatus === 0)) {
                prev.pendingDays += days;
            }
            map.set(key, prev);
        }
        return map;
    }, [allLeaveAppsRes]);
    
    const allocations = allocationsRes?.data || [];
    
    const filteredAllocations = allocations.filter((a: any) => {
        const matchSearch = (a.employee_name || "").toLowerCase().includes(search.toLowerCase()) || 
                            (a.employee || "").toLowerCase().includes(search.toLowerCase());
        
        const matchYear = yearFilter === "all" || (a.from_date && a.from_date.startsWith(yearFilter));
        const matchType = typeFilter === "all" || a.leave_type === typeFilter;
        
        return matchSearch && matchYear && matchType;
    });

    return (
        <div className="w-full pb-12 animate-in fade-in duration-300">
            
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-100">
                        Alokasi Cuti
                    </h1>
                    <p className="text-slate-500 dark:text-zinc-400 text-sm mt-1">
                        Kelola pemberian kuota cuti tahunan, pemakaian cuti, dan sisa saldo karyawan.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <LeaveAllocationModal />
                </div>
            </div>

            {/* Toolbar Filter */}
            <div className="bg-white dark:bg-zinc-950 p-4 rounded-t-xl border border-slate-200 dark:border-zinc-800 border-b-0 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
                <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input 
                        placeholder="Cari nama karyawan..." 
                        className="pl-9 bg-slate-50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <Select value={yearFilter} onValueChange={setYearFilter}>
                        <SelectTrigger className="w-[120px] bg-slate-50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800">
                            <SelectValue placeholder="Tahun" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Tahun</SelectItem>
                            <SelectItem value="2027">Tahun 2027</SelectItem>
                            <SelectItem value="2026">Tahun 2026</SelectItem>
                            <SelectItem value="2025">Tahun 2025</SelectItem>
                        </SelectContent>
                    </Select>
                    
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger className="w-[180px] bg-slate-50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800">
                            <SelectValue placeholder="Jenis Cuti" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Jenis</SelectItem>
                            {leaveTypes?.map((lt) => (
                                <SelectItem key={lt.name} value={lt.name}>{lt.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-b-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300">
                            <tr>
                                <th className="py-3.5 px-5 font-semibold text-left">Nama Karyawan</th>
                                <th className="py-3.5 px-5 font-semibold text-left">Jenis Cuti</th>
                                <th className="py-3.5 px-5 font-semibold text-left">Tipe Alokasi</th>
                                <th className="py-3.5 px-5 font-semibold text-center">Jumlah Hari</th>
                                <th className="py-3.5 px-5 font-semibold text-center">Terpakai</th>
                                <th className="py-3.5 px-5 font-semibold text-left min-w-[190px]">Sisa Saldo</th>
                                <th className="py-3.5 px-5 font-semibold text-left">Periode Berlaku</th>
                                <th className="py-3.5 px-5 font-semibold text-center w-20">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-slate-700 dark:text-zinc-200">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-zinc-400">
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                            Memuat data...
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredAllocations.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-zinc-400">
                                        Tidak ada data alokasi cuti.
                                    </td>
                                </tr>
                            ) : (
                                filteredAllocations.map((alloc: any, i: number) => {
                                    const isCarryForward = alloc.is_carry_forward === 1 || alloc.carry_forward === 1;
                                    const key = `${alloc.employee}_${alloc.leave_type}`.toLowerCase();
                                    const bal = balanceMap.get(key);
                                    const appUsage = appsSummaryMap.get(key);

                                    const totalAllocated = alloc.total_leaves_allocated ?? alloc.new_leaves_allocated ?? bal?.allocated ?? 0;
                                    
                                    // Status menunggu juga dihitung ke terpakai dan memotong sisa saldo secara tersinkron
                                    const approvedDays = appUsage ? appUsage.approvedDays : (alloc.leaves_taken ?? alloc.used ?? bal?.used ?? 0);
                                    const pendingDays = appUsage ? appUsage.pendingDays : 0;
                                    const usedDays = approvedDays + pendingDays;

                                    const remainingDays = Math.max(0, totalAllocated - usedDays);
                                    const percent = totalAllocated > 0 ? (remainingDays / totalAllocated) * 100 : 0;

                                    let progressColor = "bg-emerald-500";
                                    let textColor = "text-emerald-600 dark:text-emerald-400";
                                    if (percent <= 30 && percent > 0) {
                                        progressColor = "bg-amber-500";
                                        textColor = "text-amber-600 dark:text-amber-400";
                                    } else if (percent <= 0) {
                                        progressColor = "bg-rose-500";
                                        textColor = "text-rose-600 dark:text-rose-400";
                                    }

                                    return (
                                        <tr key={alloc.name || i} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50 transition-colors">
                                            <td className="py-4 px-5 align-middle">
                                                <div className="font-medium text-slate-900 dark:text-zinc-100">{alloc.employee_name}</div>
                                                <div className="text-xs text-slate-500 dark:text-zinc-400">{alloc.employee}</div>
                                            </td>
                                            <td className="py-4 px-5 align-middle">{alloc.leave_type}</td>
                                            <td className="py-4 px-5 align-middle">
                                                {isCarryForward ? (
                                                    <div>
                                                        <Badge variant="outline" className="text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900/50 flex items-center gap-1 w-fit">
                                                            <ArrowRightLeft className="h-3 w-3"/> Sisa Periode Sebelumnya
                                                        </Badge>
                                                        <p className="text-[11px] text-amber-600/80 dark:text-amber-400/70 mt-1 ml-0.5">
                                                            Sisa cuti dari periode lalu: {alloc.new_leaves_allocated > 0 ? `${alloc.new_leaves_allocated} hari` : '-'}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <Badge variant="outline" className="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900/50">
                                                            Alokasi Normal
                                                        </Badge>
                                                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 ml-0.5">
                                                            Kuota: {alloc.new_leaves_allocated > 0 ? `${alloc.new_leaves_allocated} hari` : '-'}
                                                        </p>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-4 px-5 text-center font-semibold text-slate-900 dark:text-zinc-100 align-middle">
                                                {totalAllocated}
                                            </td>
                                            <td className="py-4 px-5 text-center align-middle">
                                                <div className="flex flex-col items-center">
                                                    <span className="font-semibold text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 rounded-md text-xs">
                                                        {usedDays}
                                                    </span>
                                                    {pendingDays > 0 && (
                                                        <span className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5 font-medium">
                                                            ({pendingDays} menunggu)
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-5 align-middle">
                                                <div className="flex flex-col gap-1.5 w-full max-w-[190px]">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className={`font-bold ${textColor} text-sm flex items-center gap-1`}>
                                                            {remainingDays} Hari
                                                        </span>
                                                        <span className="text-slate-500 dark:text-zinc-400 font-medium text-[11px]">{Math.round(percent)}%</span>
                                                    </div>
                                                    <div className="relative w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden border border-slate-200 dark:border-zinc-800/50">
                                                        <div 
                                                            className={`absolute top-0 left-0 h-full ${progressColor} transition-all duration-700 ease-out rounded-full`}
                                                            style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-5 text-slate-500 dark:text-zinc-400 align-middle">
                                                {alloc.from_date} - {alloc.to_date}
                                            </td>
                                            <td className="py-4 px-5 text-center align-middle">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" className="h-8 w-8 p-0">
                                                            <span className="sr-only">Open menu</span>
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => setSelectedEdit(alloc)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            <span>Edit Alokasi</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950" onClick={() => setSelectedDelete(alloc)}>
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            <span>Hapus</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
            {selectedEdit && (
                <EditAllocationModal
                    allocation={selectedEdit}
                    open={!!selectedEdit}
                    onOpenChange={(v) => !v && setSelectedEdit(null)}
                />
            )}
            {selectedAdjust && (
                <AdjustAllocationModal
                    allocation={selectedAdjust}
                    open={!!selectedAdjust}
                    onOpenChange={(v) => !v && setSelectedAdjust(null)}
                />
            )}
            {selectedDelete && (
                <DeleteAllocationModal
                    allocation={selectedDelete}
                    open={!!selectedDelete}
                    onOpenChange={(v) => !v && setSelectedDelete(null)}
                />
            )}
        </div>
    );
}
