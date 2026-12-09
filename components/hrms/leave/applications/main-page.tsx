"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useMemo, useEffect, Suspense } from "react";
import { toast } from "sonner";
import { Download, Upload, Check, X, FileQuestion, CalendarDays, CheckCircle2, Clock, XCircle, ChevronDown, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { format } from "date-fns";

import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandGroup, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { fetchLeaveApplications } from "@/lib/api-hrms";
import { LeaveApplicationModal } from "./leave-application-modal";

function useLeaveApplicationsQuery() {
    return useQuery({
        queryKey: ["leave-applications-list"],
        queryFn: () => fetchLeaveApplications({ pageIndex: 0, pageSize: 999 }), // simplified for now
        placeholderData: (prev) => prev,
    });
}

function parseDateSafe(dateStr?: string) {
    if (!dateStr) return null;
    const parts = dateStr.split("T")[0].split(" ")[0].split("-");
    if (parts.length === 3) {
        if (parts[0].length === 4) {
            return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        } else if (parts[2].length === 4) {
            return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        }
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
}

function formatDate(dateVal?: string | Date) {
    if (!dateVal) return "-";
    const d = dateVal instanceof Date ? dateVal : parseDateSafe(dateVal);
    if (!d) return typeof dateVal === "string" ? dateVal : "-";
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function formatLeaveDateDisplay(fromDate?: string, toDate?: string, totalDays?: number) {
    if (!fromDate) return "-";
    const s = parseDateSafe(fromDate);
    const e = parseDateSafe(toDate || fromDate);
    if (!s || !e) return fromDate;

    const workingDays: Date[] = [];
    const current = new Date(s);
    while (current <= e) {
        const day = current.getDay();
        if (day !== 0 && day !== 6) {
            workingDays.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
    }

    if (workingDays.length === 0) {
        return formatDate(fromDate);
    }

    if (workingDays.length === 1) {
        return formatDate(workingDays[0]);
    }

    let hasGap = false;
    for (let i = 0; i < workingDays.length - 1; i++) {
        const diff = Math.round((workingDays[i + 1].getTime() - workingDays[i].getTime()) / (1000 * 60 * 60 * 24));
        if (diff > 1) {
            hasGap = true;
            break;
        }
    }

    // Point 11: jika terpotong libur/weekend, sebutkan tanggalnya saja
    if (hasGap) {
        const sameMonthYear = workingDays.every(
            (d) => d.getMonth() === workingDays[0].getMonth() && d.getFullYear() === workingDays[0].getFullYear()
        );
        if (sameMonthYear) {
            const monthYear = workingDays[0].toLocaleDateString("id-ID", { month: "short", year: "numeric" });
            const dayNumbers = workingDays.map((d) => d.getDate()).join(", ");
            return `${dayNumbers} ${monthYear}`;
        } else {
            return workingDays.map((d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" })).join(", ") + ` ${workingDays[workingDays.length - 1].getFullYear()}`;
        }
    }

    return `${formatDate(workingDays[0])} s/d ${formatDate(workingDays[workingDays.length - 1])}`;
}

function LeaveApplicationsPageInner() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    
    const searchParams = useSearchParams();
    const urlStatus = searchParams.get("status");
    const urlDate = searchParams.get("date");
    
    // Parse URL params for initial state
    const initialFilters = useMemo(() => {
        return [];
    }, []);

    const allMonths = useMemo(() => ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"], []);
    const [activeFilters, setActiveFilters] = useState<Record<string, unknown>>({});
    
    const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
    const [filterMonths, setFilterMonths] = useState<string[]>([format(new Date(), "MM")]);
    const [isExporting, setIsExporting] = useState(false);

    const { data: responseData, isLoading, isError } = useLeaveApplicationsQuery();
    const allApplications = responseData?.data || [];

    const columns = useMemo<ColumnDef<any>[]>(() => [
        {
            accessorKey: "employee_name",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Karyawan" />,
            cell: ({ row }) => (
                <div className="flex flex-col">
                    <span className="font-medium text-slate-900 dark:text-zinc-100">{row.original.employee_name}</span>
                    <span className="text-xs text-muted-foreground">{row.original.employee}</span>
                </div>
            ),
        },
        {
            accessorKey: "posting_date",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Tgl Permintaan" />,
            cell: ({ row }) => (
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {formatDate(row.original.posting_date || row.original.creation)}
                </span>
            ),
        },
        {
            accessorKey: "leave_type",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Tipe Cuti" />,
            cell: ({ row }) => <span className="font-medium">{row.original.leave_type}</span>,
        },
        {
            accessorKey: "date",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Tanggal Cuti" />,
            cell: ({ row }) => (
                <span className="text-sm">
                    {formatLeaveDateDisplay(row.original.from_date, row.original.to_date, row.original.total_leave_days)}
                </span>
            ),
        },
        {
            accessorKey: "total_leave_days",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Durasi" />,
            cell: ({ row }) => <span className="text-sm">{row.original.total_leave_days} Hari</span>,
        },
        {
            accessorKey: "status",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
            cell: ({ row }) => {
                const status = row.original.status;
                const ds = row.original.docstatus;
                const type = row.original.leave_type;
                if (status === "Approved" || ds === 1) return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">{type} (Disetujui)</Badge>;
                if (status === "Rejected" || status === "Cancelled" || ds === 2) return <Badge variant="destructive">{type} (Ditolak)</Badge>;
                return <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">{type} (Menunggu)</Badge>;
            },
        },
    ], []);

    const filteredApps = useMemo(() => {
        if (!allApplications) return [];
        return allApplications.filter((app: any) => {
            let match = true;
            const year = filterYear;

            if (year) {
                if (filterMonths.length === 12) {
                    const matchFrom = app.from_date && app.from_date.startsWith(year);
                    const matchTo = app.to_date && app.to_date.startsWith(year);
                    match = match && (matchFrom || matchTo);
                } else if (filterMonths.length === 0) {
                    match = false; // nothing selected, nothing matches
                } else {
                    let monthMatch = false;
                    for (const m of filterMonths) {
                        const target = `${year}-${m}`;
                        if ((app.from_date && app.from_date.startsWith(target)) || (app.to_date && app.to_date.startsWith(target))) {
                            monthMatch = true;
                            break;
                        }
                    }
                    match = match && monthMatch;
                }
            }
            if (activeFilters.search) {
                const search = (activeFilters.search as string).toLowerCase();
                match = match && app.employee_name?.toLowerCase().includes(search);
            }
            return match;
        });
    }, [allApplications, activeFilters, filterYear, filterMonths]);

    const totalCount = filteredApps.length;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedApps = useMemo(() => {
        const start = pagination.pageIndex * pagination.pageSize;
        return filteredApps.slice(start, start + pagination.pageSize);
    }, [filteredApps, pagination]);

    const yearOptions = useMemo(() => {
        return Array.from({ length: 5 }, (_, i) => {
            const y = new Date().getFullYear() - i;
            return { label: y.toString(), value: y.toString() };
        });
    }, []);

    const monthOptions = [
        { label: "Januari", value: "01" },
        { label: "Februari", value: "02" },
        { label: "Maret", value: "03" },
        { label: "April", value: "04" },
        { label: "Mei", value: "05" },
        { label: "Juni", value: "06" },
        { label: "Juli", value: "07" },
        { label: "Agustus", value: "08" },
        { label: "September", value: "09" },
        { label: "Oktober", value: "10" },
        { label: "November", value: "11" },
        { label: "Desember", value: "12" },
    ];

    const handleExportExcel = async () => {
        if (!filteredApps || filteredApps.length === 0) {
            toast.error("Tidak ada data pengajuan cuti untuk diekspor");
            return;
        }

        try {
            setIsExporting(true);
            const XLSX = await import("xlsx");

            const formatStatusText = (status: string) => {
                switch (status) {
                    case "Approved":
                        return "Disetujui";
                    case "Rejected":
                        return "Ditolak";
                    case "Open":
                        return "Menunggu Persetujuan";
                    default:
                        return status || "-";
                }
            };

            const rows = filteredApps.map((app: any, idx: number) => ({
                "No": idx + 1,
                "ID Pengajuan": app.name || "-",
                "ID Karyawan": app.employee || "-",
                "Nama Karyawan": app.employee_name || "-",
                "Tipe Cuti": app.leave_type || "-",
                "Dari Tanggal": app.from_date || "-",
                "Sampai Tanggal": app.to_date || "-",
                "Durasi (Hari)": app.total_leave_days ?? "-",
                "Status": formatStatusText(app.status),
                "Keterangan / Alasan": app.description || "-",
                "Tanggal Pengajuan": app.posting_date || "-",
            }));

            const worksheet = XLSX.utils.json_to_sheet(rows);

            // Pengaturan lebar kolom agar rapi saat dibuka di Excel
            worksheet["!cols"] = [
                { wch: 6 },  // No
                { wch: 24 }, // ID Pengajuan
                { wch: 18 }, // ID Karyawan
                { wch: 30 }, // Nama Karyawan
                { wch: 20 }, // Tipe Cuti
                { wch: 14 }, // Dari Tanggal
                { wch: 14 }, // Sampai Tanggal
                { wch: 14 }, // Durasi (Hari)
                { wch: 24 }, // Status
                { wch: 35 }, // Keterangan
                { wch: 18 }, // Tanggal Pengajuan
            ];

            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Daftar Cuti");

            const periodSuffix = filterMonths.length === 12
                ? `${filterYear}_Semua_Bulan`
                : filterMonths.length === 1
                    ? `${filterYear}_Bulan_${filterMonths[0]}`
                    : `${filterYear}`;

            const fileName = `Daftar_Cuti_${periodSuffix}.xlsx`;

            XLSX.writeFile(workbook, fileName);
            toast.success(`Berhasil mengunduh ${rows.length} data cuti (${fileName})`);
        } catch (error: any) {
            console.error("Gagal export excel:", error);
            toast.error("Gagal mengekspor data: " + (error?.message || "Terjadi kesalahan"));
        } finally {
            setIsExporting(false);
        }
    };

    useEffect(() => {
        if (isLoading) {
            toast.loading("Memuat data pengajuan cuti...", { id: "leaves-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data pengajuan cuti", { id: "leaves-loading" });
            return;
        }
        toast.dismiss("leaves-loading");
    }, [isLoading, isError]);

    if (isLoading && allApplications.length === 0) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-bold tracking-tight uppercase">DAFTAR CUTI</h1>
                    <p className="text-muted-foreground text-sm">
                        Daftar karyawan yang sedang atau mengajukan cuti.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        className="gap-2"
                        onClick={handleExportExcel}
                        disabled={isExporting}
                    >
                        {isExporting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Download className="h-4 w-4" />
                        )}
                        Export Excel
                    </Button>
                    <LeaveApplicationModal />
                </div>
            </div>

            <DataTableServer
                columns={columns}
                data={paginatedApps}
                loading={isLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                onFiltersChange={(f) => {
                    setActiveFilters({ ...f.filters, search: f.search });
                    setPagination(p => ({ ...p, pageIndex: 0 }));
                }}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["employee_name"],
                }}
                toolbarContent={
                    <div className="flex items-center gap-2">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-[140px] h-8 bg-slate-50 dark:bg-zinc-900/50 justify-between font-normal px-3 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50">
                                    <span className="truncate">
                                        {filterMonths.length === 12 
                                            ? "Semua Bulan" 
                                            : filterMonths.length === 0 
                                                ? "Pilih Bulan" 
                                                : filterMonths.length === 1 
                                                    ? monthOptions.find(m => m.value === filterMonths[0])?.label 
                                                    : `${filterMonths.length} Bulan`}
                                    </span>
                                    <ChevronDown className="h-4 w-4 opacity-50 shrink-0" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[160px] p-0" align="start">
                                <Command>
                                    <CommandList>
                                        <CommandGroup>
                                            <CommandItem 
                                                onSelect={() => {
                                                    if (filterMonths.length === 12) setFilterMonths([]);
                                                    else setFilterMonths(allMonths);
                                                    setPagination(p => ({ ...p, pageIndex: 0 }));
                                                }}
                                            >
                                                <div className={cn("mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary", filterMonths.length === 12 ? "bg-primary text-primary-foreground" : "opacity-50 [&_svg]:invisible")}>
                                                    <Check />
                                                </div>
                                                Semua Bulan
                                            </CommandItem>
                                            {monthOptions.map((m) => {
                                                const isSelected = filterMonths.includes(m.value);
                                                return (
                                                    <CommandItem 
                                                        key={m.value}
                                                        onSelect={() => {
                                                            if (isSelected) setFilterMonths(filterMonths.filter(x => x !== m.value));
                                                            else setFilterMonths([...filterMonths, m.value]);
                                                            setPagination(p => ({ ...p, pageIndex: 0 }));
                                                        }}
                                                    >
                                                        <div className={cn("mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary", isSelected ? "bg-primary text-primary-foreground" : "opacity-50 [&_svg]:invisible")}>
                                                            <Check />
                                                        </div>
                                                        {m.label}
                                                    </CommandItem>
                                                );
                                            })}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>

                        <Select value={filterYear} onValueChange={(val) => { setFilterYear(val); setPagination(p => ({ ...p, pageIndex: 0 })); }}>
                            <SelectTrigger className="w-[100px] h-8 bg-slate-50 dark:bg-zinc-900/50">
                                <SelectValue placeholder="Tahun" />
                            </SelectTrigger>
                            <SelectContent>
                                {yearOptions.map(y => (
                                    <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                }
            />
        </div>
    );
}

export default function LeaveApplicationsPage() {
    return (
        <Suspense fallback={
            <div className="space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-40 w-full" />
            </div>
        }>
            <LeaveApplicationsPageInner />
        </Suspense>
    );
}
