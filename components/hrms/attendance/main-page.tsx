"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    MoreHorizontal,
    Eye,
    Pencil,
    CalendarCheck,
    Clock,
    CheckCircle2,
    XCircle,
    UserX,
    MapPin,
    MapPinOff,
    Loader2,
    BarChart3,
    TrendingUp,
} from "lucide-react";
import { Combobox } from "@/components/ui/combobox";

import useProfile from "@/hooks/zustand/use-profile";
import {
    fetchAttendance,
    updateAttendance,
    deleteAttendanceCorrection,
    fetchShifts,
    type AttendanceRecord,
} from "@/lib/api-hrms";
import { AttendanceBarChart, AttendancePieChart } from "./attendance-chart";

function formatDate(dateStr?: string) {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getInitials(name?: string) {
    if (!name) return "?";
    return name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

// ─── StatCard ────────────────────────────────────────────────────────
function StatCard({
    title,
    value,
    icon: Icon,
    iconColor,
    loading,
    subtitle,
}: {
    title: string;
    value: number | string;
    icon: React.ElementType;
    iconColor: string;
    loading?: boolean;
    subtitle?: string;
}) {
    return (
        <Card className="py-4">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <Icon className={`h-5 w-5 ${iconColor}`} />
            </CardHeader>
            <CardContent className="px-4 pt-0">
                {loading ? (
                    <Skeleton className="h-8 w-16" />
                ) : (
                    <>
                        <div className="text-2xl font-bold">{value}</div>
                        {subtitle && (
                            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}

import { PeriodFilter } from "@/components/ui/period-filter";

// ─── Hook: Attendance ────────────────────────────────────────────────
function useAttendanceQuery(month: string, year: string) {
    const y = parseInt(year, 10);
    const m = parseInt(month, 10);
    const pad = (n: number) => String(n).padStart(2, "0");
    const firstDay = `${y}-${pad(m)}-01`;
    const lastDay = `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`;

    return useQuery({
        queryKey: ["attendance-list", month, year],
        queryFn: () => fetchAttendance({ from_date: firstDay, to_date: lastDay, limit: 10000 }),
        placeholderData: (prev) => prev,
    });
}



function EditAttendanceDialog({ open, onOpenChange, record }: { open: boolean; onOpenChange: (open: boolean) => void; record: AttendanceRecord | null; }) {
    const queryClient = useQueryClient();
    const { data: shifts } = useQuery({ queryKey: ["shifts"], queryFn: () => fetchShifts() });
    const [form, setForm] = useState({ status: "", custom_attendance_type: "WFO", shift: "", working_hours: 0 });

    useEffect(() => {
        if (record && open) setForm({
            status: record.status || "Present",
            custom_attendance_type: record.custom_attendance_type || record.attendance_type || (record.status === "Work From Home" ? "WFH" : "WFO"),
            shift: record.shift || "",
            working_hours: record.working_hours || (record.status === "Absent" ? 0 : 8),
        });
    }, [record, open]);

    const mutation = useMutation({
        mutationFn: async () => updateAttendance({
            name: record!.name,
            status: form.status,
            custom_attendance_type: form.custom_attendance_type,
            attendance_type: form.custom_attendance_type,
            work_arrangement: form.custom_attendance_type,
            shift_type: form.shift || undefined,
            working_hours: form.working_hours,
        }),
        onSuccess: () => { toast.success("Kehadiran berhasil diupdate"); queryClient.invalidateQueries({ queryKey: ["attendance-list"] }); onOpenChange(false); },
        onError: (error: Error) => toast.error(`Gagal mengupdate kehadiran: ${error.message}`),
    });

    if (!record) return null;
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle className="text-xl font-bold">Edit Kehadiran</DialogTitle></DialogHeader>
                <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="mt-4">
                    <div className="grid gap-6 py-4">
                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label>Status</Label>
                            <Select value={form.status} onValueChange={(v) => {
                                let newType = form.custom_attendance_type;
                                if (v === "Work From Home") newType = "WFH";
                                else if (v === "Present" && newType === "WFH") newType = "WFO";
                                setForm({ ...form, status: v, custom_attendance_type: newType, working_hours: v === "Absent" || v === "On Leave" ? 0 : form.working_hours });
                            }}>
                                <SelectTrigger><SelectValue placeholder="Pilih Status" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Present">Hadir</SelectItem>
                                    <SelectItem value="Work From Home">WFH</SelectItem>
                                    <SelectItem value="On Leave">Cuti / Izin</SelectItem>
                                    <SelectItem value="Absent">Tidak Hadir</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label>Tipe Kehadiran</Label>
                            <Select
                                value={form.custom_attendance_type || "WFO"}
                                onValueChange={(typeVal) => {
                                    let newStatus = form.status;
                                    if (typeVal === "WFH") newStatus = "Work From Home";
                                    else if (typeVal === "WFO" && newStatus === "Work From Home") newStatus = "Present";
                                    setForm({ ...form, custom_attendance_type: typeVal, status: newStatus });
                                }}
                            >
                                <SelectTrigger><SelectValue placeholder="Pilih Tipe Kehadiran" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WFO">WFO (Work From Office)</SelectItem>
                                    <SelectItem value="WFH">WFH (Work From Home)</SelectItem>
                                    <SelectItem value="WFA">WFA (Work From Anywhere)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label>Tipe Shift</Label>
                            <Combobox
                                value={form.shift}
                                onChange={(v) => setForm({ ...form, shift: v as string })}
                                placeholder="Pilih Shift"
                                emptyMessage="Tidak ada shift"
                                options={(Array.isArray(shifts) ? shifts : ((shifts as any)?.message || []))?.map((shift: any) => {
                                    const val = shift.name || shift.shift_type_name || shift.shift_name;
                                    return {
                                        label: shift.shift_type_name || shift.shift_name || shift.name,
                                        value: val,
                                    };
                                }) || []}
                            />
                        </div>
                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label>Jam Kerja</Label>
                            <Input type="number" step="0.5" value={form.working_hours} onChange={(e) => setForm({ ...form, working_hours: parseFloat(e.target.value) || 0 })} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
                        <Button type="submit" disabled={mutation.isPending} className="bg-red-600 hover:bg-red-700 text-white px-8">{mutation.isPending ? "Menyimpan..." : "Simpan"}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────
export default function MainPageAttendance({ embedded = false }: { embedded?: boolean } = {}) {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<any>({});
    const [statusTab, setStatusTab] = useState("all");
    const [periodMonth, setPeriodMonth] = useState<string>(String(new Date().getMonth() + 1));
    const [periodYear, setPeriodYear] = useState<string>(String(new Date().getFullYear()));
    const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const queryClient = useQueryClient();

    const deleteMutation = useMutation({
        mutationFn: (name: string) => deleteAttendanceCorrection(name),
        onSuccess: () => { toast.success("Kehadiran berhasil dibatalkan"); queryClient.invalidateQueries({ queryKey: ["attendance-list"] }); },
        onError: (error: Error) => toast.error(`Gagal membatalkan kehadiran: ${error.message}`),
    });

    const { isLoading: profileLoading, hasHydrated } = useProfile();
    const {
        data: allAttendance,
        isLoading,
        isFetching,
        isError,
    } = useAttendanceQuery(periodMonth, periodYear);

    const attendanceList = useMemo(() => {
        if (!allAttendance) return [];
        let filtered = [...allAttendance];

        // Status tab filter
        if (statusTab !== "all") {
            filtered = filtered.filter((item) => item.status === statusTab);
        }

        // Search filter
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
    }, [allAttendance, statusTab, filters]);

    const totalCount = attendanceList.length;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedAttendance = useMemo(() => {
        const start = pagination.pageIndex * pagination.pageSize;
        return attendanceList.slice(start, start + pagination.pageSize);
    }, [attendanceList, pagination]);

    // Stats from currently visible data
    const stats = useMemo(() => {
        const source = allAttendance || [];
        const todayStr = new Date().toISOString().split("T")[0];
        const todayRecords = source.filter((i) => i.attendance_date === todayStr);

        const isPresentStatus = (status: string) => 
            status !== "Absent" && status !== "Tidak Hadir" && status !== "On Leave" && status !== "Cuti";

        return {
            total: source.length,
            present: source.filter((i) => isPresentStatus(i.status)).length,
            absent: source.filter((i) => !isPresentStatus(i.status)).length,
            todayTotal: todayRecords.length,
            todayPresent: todayRecords.filter((i) => isPresentStatus(i.status)).length,
        };
    }, [allAttendance]);

    // Attendance rate
    const attendanceRate = stats.total > 0
        ? Math.round((stats.present / stats.total) * 100)
        : 0;

    const loading = profileLoading || !hasHydrated;
    const tableLoading = loading || isLoading || isFetching;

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

    const getStatusBadge = (status: string) => {
        const map: Record<string, { dotColor: string; label: string; textColor: string }> = {
            Present: { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            "Work From Home": { dotColor: "bg-blue-500", label: "WFH", textColor: "text-blue-600" },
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

    const getLocationBadge = (record: AttendanceRecord) => {
        if (record.latitude && record.longitude) {
            return (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                    <MapPin className="h-3 w-3" />
                    <span className="hidden lg:inline">Tercatat</span>
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPinOff className="h-3 w-3" />
                <span className="hidden lg:inline">-</span>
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
            id: "location",
            header: () => <span className="text-xs text-muted-foreground">Lokasi</span>,
            cell: ({ row }) => getLocationBadge(row.original),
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
                        <DropdownMenuItem className="gap-2">
                            <Eye className="h-4 w-4" />
                            Lihat Detail
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2" onClick={() => { setSelectedRecord(row.original); setEditModalOpen(true); }}>
                            <Pencil className="h-4 w-4" />
                            Edit Kehadiran
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2 text-red-600" onClick={() => {
                            if (confirm(`Batalkan kehadiran untuk ${row.original.employee_name || row.original.employee}?`)) {
                                deleteMutation.mutate(row.original.name);
                            }
                        }}>
                            <UserX className="h-4 w-4" />
                            Batalkan
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                </div>
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    {!embedded && (
                        <h1 className="text-2xl font-bold tracking-tight uppercase">Kehadiran</h1>
                    )}
                    <p className="text-muted-foreground text-sm">
                        Pantau dan kelola catatan kehadiran harian karyawan
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <PeriodFilter
                        defaultMonth={periodMonth}
                        defaultYear={periodYear}
                        onFilterChange={(month, year) => {
                            setPeriodMonth(month);
                            setPeriodYear(year);
                            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                        }}
                    />
                </div>
            </div>

            <div className="space-y-6">
                {/* Stat Cards */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <StatCard
                        title="TOTAL HARI KERJA"
                        value={stats.total}
                        icon={CalendarCheck}
                        iconColor="text-slate-600 dark:text-slate-400"
                        loading={tableLoading}
                        subtitle={`Tingkat kehadiran: ${attendanceRate}%`}
                    />
                    <StatCard
                        title="HADIR (PRESENT / WFH)"
                        value={stats.present}
                        icon={CheckCircle2}
                        iconColor="text-emerald-500"
                        loading={tableLoading}
                        subtitle={stats.total > 0 ? `${attendanceRate}% dari total hari kerja` : undefined}
                    />
                    <StatCard
                        title="TIDAK HADIR / CUTI"
                        value={stats.absent}
                        icon={XCircle}
                        iconColor="text-red-500"
                        loading={tableLoading}
                        subtitle={stats.total > 0 ? `${Math.round((stats.absent / stats.total) * 100)}% dari total hari kerja` : undefined}
                    />
                </div>

                {/* Charts */}
                {allAttendance && allAttendance.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-2">
                            <AttendanceBarChart data={allAttendance} />
                        </div>
                        <AttendancePieChart data={allAttendance} />
                    </div>
                )}

                    {/* Daftar Kehadiran dipindahkan ke /hrms/attendance/list */}
            </div>
        </div>
    );
}
