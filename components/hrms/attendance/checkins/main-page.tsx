"use client";

import { useQuery } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { LogIn, LogOut, MonitorSmartphone, MapPin, MapPinOff, MoreHorizontal, Eye, Pencil, UserX } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchEmployeeCheckins, fetchAttendance, AttendanceRecord } from "@/lib/api-hrms";
import { CheckinModal } from "./checkin-modal";
import { CheckinDetailsModal } from "../list/checkin-details-modal";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

function QuickDateFilter({ value, onChange }: { value: string; onChange: (val: string) => void }) {
    return (
        <Tabs value={value} onValueChange={onChange} className="w-auto">
            <TabsList className="h-9">
                <TabsTrigger value="all" className="text-xs">Semua</TabsTrigger>
                <TabsTrigger value="today" className="text-xs">Hari Ini</TabsTrigger>
                <TabsTrigger value="week" className="text-xs">Minggu Ini</TabsTrigger>
                <TabsTrigger value="month" className="text-xs">Bulan Ini</TabsTrigger>
            </TabsList>
        </Tabs>
    );
}

function getInitials(name: string) {
    if (!name) return "U";
    return name.substring(0, 2).toUpperCase();
}

function formatDate(dateStr: string) {
    if (!dateStr) return "-";
    try {
        return format(new Date(dateStr), "dd MMM yyyy", { locale: id });
    } catch {
        return dateStr;
    }
}

function formatTime(dateStr?: string) {
    if (!dateStr) return "-";
    let safeDateStr = dateStr;
    if (typeof safeDateStr === "string") {
        if (safeDateStr.length <= 8) return safeDateStr.substring(0, 5);
        if (safeDateStr.includes(" ")) safeDateStr = safeDateStr.replace(" ", "T");
    }
    const date = new Date(safeDateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
}

function useCheckinsQuery() {
    return useQuery({
        queryKey: ["employee-checkins"],
        queryFn: () => fetchEmployeeCheckins(),
        placeholderData: (prev) => prev,
    });
}

function useAttendanceQuery() {
    return useQuery<AttendanceRecord[]>({
        queryKey: ["attendance-list"],
        queryFn: () => fetchAttendance(),
        placeholderData: (prev) => prev,
    });
}

export default function CheckinsPage() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [statusTab, setStatusTab] = useState("all");
    const [dateFilter, setDateFilter] = useState("all");
    const [filters, setFilters] = useState<any>({});
    
    const [selectedDetail, setSelectedDetail] = useState<{ employee: string; date: string; name: string } | null>(null);

    const { data: allAttendance, isLoading, isFetching, isError } = useAttendanceQuery();
    const { data: allCheckins, isLoading: checkinsLoading } = useCheckinsQuery();

    const getDateRange = useCallback((filter: string) => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        const formatDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const today = formatDate(now);

        switch (filter) {
            case "today":
                return { start: today, end: today };
            case "week": {
                const dayOfWeek = now.getDay();
                const monday = new Date(now);
                monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
                return { start: formatDate(monday), end: today };
            }
            case "month": {
                const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                return { start: formatDate(firstDay), end: today };
            }
            default:
                return null;
        }
    }, []);

    const attendanceList = useMemo(() => {
        if (!allAttendance) return [];
        let filtered = [...allAttendance];

        if (statusTab !== "all") {
            if (statusTab === "Present") {
                filtered = filtered.filter((item) => item.status === "Present" || item.status === "Work From Home" || item.status === "WFH" || item.status === "WFA");
            } else {
                filtered = filtered.filter((item) => item.status === statusTab);
            }
        }

        const dateRange = getDateRange(dateFilter);
        if (dateRange) {
            filtered = filtered.filter((item) => {
                const d = item.attendance_date;
                return d >= dateRange.start && d <= dateRange.end;
            });
        }

        if (filters?.search && filters?.searchType === "column") {
            const searchValue = (filters.filters?.employee_name || "").toLowerCase();
            if (searchValue) {
                filtered = filtered.filter((item) =>
                    item.employee_name?.toLowerCase().includes(searchValue) ||
                    item.employee?.toLowerCase().includes(searchValue)
                );
            }
        }

        return filtered;
    }, [allAttendance, statusTab, dateFilter, filters, getDateRange]);

    const totalCount = attendanceList.length;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedAttendance = useMemo(() => {
        const start = pagination.pageIndex * pagination.pageSize;
        return attendanceList.slice(start, start + pagination.pageSize);
    }, [attendanceList, pagination]);

    const getStatusBadge = (status: string) => {
        const map: Record<string, { dotColor: string; label: string; textColor: string }> = {
            Present: { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            "Work From Home": { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            "WFH": { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            "WFA": { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            "On Leave": { dotColor: "bg-purple-500", label: "CUTI / IZIN", textColor: "text-purple-600" },
            Absent: { dotColor: "bg-red-500", label: "TIDAK HADIR", textColor: "text-red-600" },
        };
        const s = map[status] || { dotColor: "bg-gray-400", label: status, textColor: "text-muted-foreground" };
        return (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                <span className={`h-2 w-2 rounded-full ${s.dotColor}`} />
                <span className={s.textColor}>{s.label}</span>
            </span>
        );
    };



    const columns: ColumnDef<any>[] = [
        {
            accessorKey: "attendance_date",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Tanggal" />,
            cell: ({ row }) => <span className="font-medium">{formatDate(row.original.attendance_date)}</span>,
        },
        {
            accessorKey: "employee_name",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Karyawan" />,
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 bg-slate-200 dark:bg-slate-700">
                            <AvatarFallback className="text-xs font-semibold bg-slate-200 dark:bg-slate-700">
                                {getInitials(item.employee_name || item.employee)}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-medium text-sm leading-none">{item.employee_name || "-"}</p>
                            <p className="text-xs text-muted-foreground mt-1">{item.employee}</p>
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: "shift",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Shift" />,
            cell: ({ row }) => <span>{row.original.shift || "-"}</span>,
        },
        {
            accessorKey: "working_hours",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Jam Kerja" />,
            cell: ({ row }) => (
                <span>{row.original.working_hours ? `${row.original.working_hours} Jam` : "-"}</span>
            ),
        },
        {
            accessorKey: "status",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
            cell: ({ row }) => getStatusBadge(row.original.status),
        },
        {
            id: "in_time",
            header: () => <span className="text-xs text-muted-foreground">Check In</span>,
            cell: ({ row }) => (
                <span className="font-mono">{formatTime(row.original.in_time)}</span>
            ),
        },
        {
            id: "out_time",
            header: () => <span className="text-xs text-muted-foreground">Check Out</span>,
            cell: ({ row }) => (
                <span className="font-mono">{formatTime(row.original.out_time)}</span>
            ),
        },
        {
            id: "actions",
            header: () => <span className="text-xs text-muted-foreground">Aksi</span>,
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2" onClick={() => setSelectedDetail({
                            employee: row.original.employee,
                            name: row.original.employee_name,
                            date: row.original.attendance_date
                        })}>
                            <Eye className="h-4 w-4" />
                            Lihat Detail
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2">
                            <Pencil className="h-4 w-4" />
                            Edit Kehadiran
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2 text-red-600">
                            <UserX className="h-4 w-4" />
                            Batalkan
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    const tableLoading = isLoading || isFetching;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Memuat data kehadiran...", { id: "attendance-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data kehadiran", { id: "attendance-loading" });
            return;
        }
        toast.dismiss("attendance-loading");
    }, [tableLoading, isError]);

    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    const onFiltersChange = (newFilters: any) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setFilters(newFilters);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }, 500);
    };

    // Derived checkins for the selected detail
    const detailCheckins = useMemo(() => {
        if (!selectedDetail || !allCheckins) return [];
        return allCheckins.filter((c: any) => 
            c.employee === selectedDetail.employee && 
            c.time?.startsWith(selectedDetail.date)
        ).sort((a: any, b: any) => new Date(a.time).getTime() - new Date(b.time).getTime());
    }, [selectedDetail, allCheckins]);

    return (
        <div className="w-full space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-bold tracking-tight uppercase text-foreground dark:text-slate-100">Daftar Kehadiran</h1>
                    <p className="text-muted-foreground dark:text-slate-400 text-sm">
                        Data kehadiran harian karyawan beserta log check-in/out.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <CheckinModal />
                </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <QuickDateFilter value={dateFilter} onChange={(val) => {
                    setDateFilter(val);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }} />
            </div>

            <Tabs value={statusTab} onValueChange={(val) => { setStatusTab(val); setPagination((prev) => ({ ...prev, pageIndex: 0 })); }} className="w-full">
                <TabsList variant="underline">
                    <TabsTrigger value="all" variant="underline">Semua</TabsTrigger>
                    <TabsTrigger value="Present" variant="underline">Hadir</TabsTrigger>
                    <TabsTrigger value="On Leave" variant="underline">Cuti / Izin</TabsTrigger>
                    <TabsTrigger value="Absent" variant="underline">Tidak Hadir</TabsTrigger>
                </TabsList>
            </Tabs>

            <DataTableServer
                columns={columns}
                data={paginatedAttendance}
                loading={tableLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["employee_name"],
                    label: ["Cari karyawan..."],
                }}
                filter={[]}
                onFiltersChange={(f) => onFiltersChange(f)}
            />

            {/* Modal Detail Checkin */}
            <CheckinDetailsModal 
                open={!!selectedDetail} 
                onOpenChange={(open) => !open && setSelectedDetail(null)} 
                record={selectedDetail} 
            />
        </div>
    );
}