"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Download, Filter, CalendarClock, TrendingDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { fetchEmployees, fetchAllLeaveBalances, type Employee, type LeaveBalanceEntry } from "@/lib/api-hrms";

interface BalanceRow {
    employee: Employee;
    leave_type: string;
    allocated: number;
    used: number;
    balance: number;
}

export default function LeaveBalancePage() {
    const [search, setSearch] = useState("");

    // 1. Fetch all employees
    const { data: employees, isLoading: isLoadingEmployees } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
    });

    // 2. Fetch leave balances for all employees
    const { data: allBalances, isLoading: isLoadingBalances } = useQuery({
        queryKey: ["leave-balances-all", employees?.map(e => e.name).join(",")],
        queryFn: () => fetchAllLeaveBalances(employees || []),
        enabled: !!employees && employees.length > 0,
    });

    const isLoading = isLoadingEmployees || isLoadingBalances;

    // 3. Flatten to rows: one row per employee × leave_type
    const rows: BalanceRow[] = useMemo(() => {
        if (!allBalances) return [];
        const result: BalanceRow[] = [];
        for (const item of allBalances) {
            for (const bal of item.balances) {
                result.push({
                    employee: item.employee,
                    leave_type: bal.leave_type,
                    allocated: bal.allocated ?? 0,
                    used: bal.used ?? 0,
                    balance: bal.balance ?? 0,
                });
            }
        }
        return result;
    }, [allBalances]);

    // 4. Filter by search
    const filteredRows = useMemo(() => {
        if (!search) return rows;
        const q = search.toLowerCase();
        return rows.filter(r =>
            r.employee.employee_name?.toLowerCase().includes(q) ||
            r.employee.name?.toLowerCase().includes(q) ||
            r.leave_type?.toLowerCase().includes(q)
        );
    }, [rows, search]);

    // Helper: get initials
    const getInitials = (name: string) => {
        return name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
    };

    return (
        <div className="w-full pb-12 animate-in fade-in duration-500">
            
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-100">
                        Saldo Cuti Karyawan
                    </h1>
                    <p className="text-slate-500 dark:text-zinc-400 text-sm mt-1">
                        Pantau sisa hak cuti karyawan secara visual dan kelola pemakaian cuti tahunan.
                    </p>
                </div>
            </div>

            {/* Filter Toolbar */}
            <div className="bg-white dark:bg-zinc-950 p-4 rounded-t-xl border border-slate-200 dark:border-zinc-800 border-b-0 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input 
                        placeholder="Cari nama karyawan atau ID..." 
                        className="pl-9 bg-slate-50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800 focus:bg-white dark:bg-zinc-950 transition-colors"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

            </div>

            {/* Data Table */}
            <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-b-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 font-medium">
                            <tr>
                                <th className="py-4 px-6 font-semibold">Karyawan</th>
                                <th className="py-4 px-6 font-semibold">Tipe Cuti</th>
                                <th className="py-4 px-6 font-semibold text-center w-24">Total Hak</th>
                                <th className="py-4 px-6 font-semibold text-center w-24">Terpakai</th>
                                <th className="py-4 px-6 font-semibold w-56 text-slate-900 dark:text-zinc-50">Sisa Saldo</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-slate-700 dark:text-zinc-200">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center text-slate-500 dark:text-zinc-400">
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                            Memuat data saldo cuti...
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredRows.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center text-slate-500 dark:text-zinc-400">
                                        {search ? "Tidak ada karyawan yang cocok dengan pencarian." : "Belum ada data saldo cuti."}
                                    </td>
                                </tr>
                            ) : (
                                filteredRows.map((row, i) => {
                                    const percent = row.allocated > 0 ? (row.balance / row.allocated) * 100 : 0;
                                    
                                    let progressColor = "bg-green-500";
                                    let textColor = "text-green-700";
                                    if (percent <= 30 && percent > 0) {
                                        progressColor = "bg-amber-500";
                                        textColor = "text-amber-700";
                                    } else if (percent <= 0) {
                                        progressColor = "bg-red-500";
                                        textColor = "text-red-700";
                                    }

                                    return (
                                        <tr key={`${row.employee.name}-${row.leave_type}-${i}`} className="hover:bg-slate-50 dark:bg-zinc-900/50 transition-colors group">
                                            <td className="py-4 px-6">
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-9 w-9 bg-slate-100 border border-slate-200 dark:border-zinc-800">
                                                        <AvatarFallback className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
                                                            {getInitials(row.employee.employee_name || row.employee.name)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex flex-col">
                                                        <span className="font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-[#CD4849] transition-colors cursor-pointer">
                                                            {row.employee.employee_name}
                                                        </span>
                                                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
                                                            {row.employee.name}
                                                            {row.employee.department && (
                                                                <>
                                                                    <span className="h-1 w-1 rounded-full bg-slate-300"></span>
                                                                    {row.employee.department}
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            
                                            <td className="py-4 px-6">
                                                <span className="text-slate-700 dark:text-zinc-200">{row.leave_type}</span>
                                            </td>
                                            
                                            <td className="py-4 px-6 text-center">
                                                <span className="font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">{row.allocated}</span>
                                            </td>
                                            
                                            <td className="py-4 px-6 text-center">
                                                <div className="flex items-center justify-center gap-1.5 text-slate-600 dark:text-zinc-300">
                                                    <span className="font-medium">{row.used}</span>
                                                </div>
                                            </td>
                                            
                                            <td className="py-4 px-6">
                                                <div className="flex flex-col gap-2 w-full max-w-[180px]">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className={`font-bold ${textColor} text-sm flex items-center gap-1`}>
                                                            {row.balance} Hari
                                                        </span>
                                                        <span className="text-slate-500 dark:text-zinc-400 font-medium">{Math.round(percent)}%</span>
                                                    </div>
                                                    <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200 dark:border-zinc-800/50">
                                                        <div 
                                                            className={`absolute top-0 left-0 h-full ${progressColor} transition-all duration-1000 ease-out rounded-full`}
                                                            style={{ width: `${Math.max(0, percent)}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
                
                {/* Footer */}
                <div className="border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 p-4 flex items-center justify-between">
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Menampilkan {filteredRows.length} data saldo cuti
                    </p>
                </div>
            </div>
            
        </div>
    );
}
