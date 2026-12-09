"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useRef, useEffect, useMemo } from "react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    CheckCircle2,
    XCircle,
    Clock,
    FileText,
    Check,
    X,
    BarChart3,
    CalendarDays,
    TrendingUp,
} from "lucide-react";

import useProfile from "@/hooks/zustand/use-profile";
import {
    fetchLeaveStats,
    updateLeaveStatus,
    type LeaveApplication,
} from "@/lib/api-hrms";
import LeaveRequestDialog from "./leave-request-dialog";
import { LeaveTypePieChart, LeaveMonthlyBarChart } from "./leave-chart";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "";

function formatDate(dateStr: string) {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

// ---------- Hooks ----------

function useLeaveQuery(
    pageIndex: number,
    pageSize: number,
    statusTab: string,
    tableFilters?: any
) {
    return useQuery({
        queryKey: ["leave-list", pageIndex, pageSize, statusTab, tableFilters],
        queryFn: async () => {
            const limitStart = pageIndex * pageSize;
            const fields = JSON.stringify([
                "name",
                "employee",
                "employee_name",
                "leave_type",
                "from_date",
                "to_date",
                "total_leave_days",
                "status",
                "description",
                "posting_date",
            ]);

            const filters: any[] = [];

            if (statusTab !== "all") {
                const statusMap: Record<string, string> = {
                    pending: "Open",
                    approved: "Approved",
                    rejected: "Rejected",
                };
                if (statusMap[statusTab]) {
                    filters.push(["status", "=", statusMap[statusTab]]);
                }
            }

            if (tableFilters?.search && tableFilters?.searchType === "column") {
                const searchValue = tableFilters.filters?.employee_name || "";
                if (searchValue) {
                    filters.push(["employee_name", "like", `%${searchValue}%`]);
                }
            }

            const filtersParam = filters.length > 0 ? `&filters=${JSON.stringify(filters)}` : "";

            const res = await fetch(
                `${BASE}/api/api/resource/Leave Application?fields=${fields}&limit_page_length=${pageSize}&limit_start=${limitStart}&order_by=posting_date desc${filtersParam}`
            );

            if (!res.ok) throw await res.json();
            return res.json();
        },
        placeholderData: (prev) => prev,
    });
}

function useAllLeavesForCharts() {
    return useQuery({
        queryKey: ["leave-all-for-charts"],
        queryFn: async () => {
            const fields = JSON.stringify([
                "name",
                "employee",
                "employee_name",
                "leave_type",
                "from_date",
                "to_date",
                "total_leave_days",
                "status",
                "posting_date",
            ]);

            const res = await fetch(
                `${BASE}/api/api/resource/Leave Application?fields=${fields}&limit_page_length=0&order_by=posting_date desc`
            );

            if (!res.ok) throw new Error("Failed to fetch leaves for charts");
            const json = await res.json();
            return json.data || [];
        },
        staleTime: 2 * 60 * 1000,
    });
}

function useLeaveCountQuery() {
    return useQuery({
        queryKey: ["leave-count"],
        queryFn: () => fetchLeaveStats(),
    });
}

function useLeaveActionMutation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({
            leaveName,
            action,
        }: {
            leaveName: string;
            action: "Approved" | "Rejected";
        }) => {
            return updateLeaveStatus(leaveName, action);
        },
        onMutate: ({ action }) => {
            const toastId = toast.loading(
                action === "Approved" ? "Menyetujui pengajuan cuti..." : "Menolak pengajuan cuti..."
            );
            return { toastId };
        },
        onSuccess: (_, variables, context) => {
            toast.success(
                variables.action === "Approved"
                    ? "Pengajuan cuti disetujui"
                    : "Pengajuan cuti ditolak",
                { id: context?.toastId }
            );
            queryClient.invalidateQueries({ queryKey: ["leave-list"] });
            queryClient.invalidateQueries({ queryKey: ["leave-count"] });
            queryClient.invalidateQueries({ queryKey: ["leave-stats"] });
            queryClient.invalidateQueries({ queryKey: ["leave-all-for-charts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
            queryClient.invalidateQueries({ queryKey: ["approvals-inbox"] });
        },
        onError: (_, __, context) => {
            toast.error("Gagal memproses pengajuan cuti", { id: context?.toastId });
        },
    });
}

// ---------- Components ----------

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

// ---------- Main Page ----------

export default function MainPageLeave() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<any>({});
    const [statusTab, setStatusTab] = useState("all");
    const [addDialogOpen, setAddDialogOpen] = useState(false);


    const { isLoading: profileLoading, hasHydrated } = useProfile();

    const {
        data,
        isLoading,
        isFetching,
        isError,
    } = useLeaveQuery(pagination.pageIndex, pagination.pageSize, statusTab, filters);

    const { data: counts, isLoading: countsLoading } = useLeaveCountQuery();
    const { data: allLeaves } = useAllLeavesForCharts();

    const leaveAction = useLeaveActionMutation();

    const leaves = Array.isArray(data?.data) ? data.data : [];

    const totalCount = counts?.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));

    const loading = profileLoading || !hasHydrated;
    const tableLoading = loading || isLoading || isFetching;
    const actionLoading = leaveAction.isPending;

    // Approval rate
    const approvalRate = counts && counts.total > 0
        ? Math.round((counts.approved / counts.total) * 100)
        : 0;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Memuat data cuti...", { id: "leave-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data cuti", { id: "leave-loading" });
            return;
        }
        toast.dismiss("leave-loading");
    }, [tableLoading, isError]);

    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    const onFiltersChange = (newFilters: any) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }
        debounceRef.current = setTimeout(() => {
            setFilters(newFilters);
        }, 1000);
    };

    // ---------- Columns ----------

    const getStatusBadge = (status: string, leaveType?: string) => {
        const map: Record<string, { color: string; label: string }> = {
            Open: { color: "bg-amber-500", label: "Pending" },
            Approved: { color: "bg-emerald-500", label: "Disetujui" },
            Rejected: { color: "bg-red-500", label: "Ditolak" },
            Cancelled: { color: "bg-gray-400", label: "Dibatalkan" },
        };
        const s = map[status] || { color: "bg-gray-400", label: status };
        const label = leaveType ? `${leaveType} (${s.label})` : s.label;
        return (
            <Badge variant="outline" className="cursor-default gap-2">
                <span className={`h-2 w-2 rounded-full ${s.color}`} />
                {label}
            </Badge>
        );
    };

    const columns: ColumnDef<any>[] = [
        {
            accessorKey: "employee_name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Karyawan" />
            ),
            cell: ({ row }) => (
                <div>
                    <div className="font-medium">{row.original.employee_name}</div>
                    <div className="text-xs text-muted-foreground">{row.original.employee}</div>
                </div>
            ),
        },
        {
            accessorKey: "leave_type",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Jenis Cuti" />
            ),
            cell: ({ row }) => (
                <Badge variant="secondary" className="font-normal">
                    {row.original.leave_type}
                </Badge>
            ),
        },
        {
            id: "period",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Periode" />
            ),
            cell: ({ row }) => (
                <span className="text-sm">
                    {formatDate(row.original.from_date)} — {formatDate(row.original.to_date)}
                </span>
            ),
        },
        {
            accessorKey: "total_leave_days",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Durasi" />
            ),
            cell: ({ row }) => (
                <span className="text-sm font-medium">
                    {row.original.total_leave_days} hari
                </span>
            ),
        },
        {
            accessorKey: "status",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Status" />
            ),
            cell: ({ row }) => getStatusBadge(row.original.status, row.original.leave_type),
        },
        {
            id: "actions",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Aksi" />
            ),
            cell: ({ row }) => {
                const leave = row.original;

                if (leave.status !== "Open") {
                    return <span className="text-xs text-muted-foreground">—</span>;
                }

                return (
                    <div className="flex items-center gap-1">
                        <AlertDialog>
                            <TooltipProvider>
                                <Tooltip>
                                    <AlertDialogTrigger asChild>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                                                disabled={tableLoading || actionLoading}
                                            >
                                                <Check className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                    </AlertDialogTrigger>
                                    <TooltipContent>Setujui</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>

                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        Setujui cuti {leave.employee_name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {leave.leave_type}: {formatDate(leave.from_date)} — {formatDate(leave.to_date)} ({leave.total_leave_days} hari)
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Batal</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={() =>
                                            leaveAction.mutate({
                                                leaveName: leave.name,
                                                action: "Approved",
                                            })
                                        }
                                    >
                                        Setujui
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>

                        <AlertDialog>
                            <TooltipProvider>
                                <Tooltip>
                                    <AlertDialogTrigger asChild>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                                                disabled={tableLoading || actionLoading}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                    </AlertDialogTrigger>
                                    <TooltipContent>Tolak</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>

                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        Tolak cuti {leave.employee_name}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {leave.leave_type}: {formatDate(leave.from_date)} — {formatDate(leave.to_date)} ({leave.total_leave_days} hari)
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Batal</AlertDialogCancel>
                                    <AlertDialogAction
                                        className="bg-destructive text-white hover:bg-destructive/90"
                                        onClick={() =>
                                            leaveAction.mutate({
                                                leaveName: leave.name,
                                                action: "Rejected",
                                            })
                                        }
                                    >
                                        Tolak
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                );
            },
        },
    ];

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-4 w-48" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full" />
                    ))}
                </div>
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight uppercase">Pengajuan Cuti</h1>
                    <p className="text-muted-foreground text-sm">
                        Kelola pengajuan cuti karyawan — Cuti Tahunan, Sakit, Melahirkan, dll.
                    </p>
                </div>
                <div className="flex items-center gap-2">

                    <LeaveRequestDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title="Total Pengajuan"
                    value={counts?.total ?? 0}
                    icon={FileText}
                    iconColor="text-blue-500"
                    loading={countsLoading}
                />
                <StatCard
                    title="Disetujui"
                    value={counts?.approved ?? 0}
                    icon={CheckCircle2}
                    iconColor="text-emerald-500"
                    loading={countsLoading}
                    subtitle={`Tingkat persetujuan: ${approvalRate}%`}
                />
                <StatCard
                    title="Pending"
                    value={counts?.open ?? 0}
                    icon={Clock}
                    iconColor="text-amber-500"
                    loading={countsLoading}
                    subtitle="Menunggu persetujuan"
                />
                <StatCard
                    title="Ditolak"
                    value={counts?.rejected ?? 0}
                    icon={XCircle}
                    iconColor="text-red-500"
                    loading={countsLoading}
                />
            </div>

            {/* Charts */}
            {allLeaves && allLeaves.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <LeaveTypePieChart data={allLeaves} />
                    <LeaveMonthlyBarChart data={allLeaves} />
                </div>
            )}

            {/* Tabs */}
            <Tabs value={statusTab} onValueChange={(val) => {
                setStatusTab(val);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}>
                <TabsList>
                    <TabsTrigger value="all">
                        Semua
                        {counts && (
                            <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[10px]">
                                {counts.total}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="pending">
                        Pending
                        {counts && counts.open > 0 && (
                            <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                                {counts.open}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="approved">Disetujui</TabsTrigger>
                    <TabsTrigger value="rejected">Ditolak</TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Data Table */}
            <DataTableServer
                columns={columns}
                data={leaves}
                loading={tableLoading || actionLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["employee_name"],
                    label: ["nama karyawan"],
                }}
                onFiltersChange={(f) => onFiltersChange(f)}
            />
        </div>
    );
}
