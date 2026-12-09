"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { Download, Upload, Check, X, FileClock, Trash2 } from "lucide-react";

import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { fetchAttendanceCorrections, processAttendanceCorrection } from "@/lib/api-hrms";
import { CorrectionModal } from "./correction-modal";

function useCorrectionsQuery() {
    return useQuery({
        queryKey: ["corrections-list"],
        queryFn: () => fetchAttendanceCorrections(),
        placeholderData: (prev) => prev,
    });
}

function formatTimeOnly(timeStr?: string | null) {
    if (!timeStr) return "-";
    if (timeStr.includes(" ")) {
        const parts = timeStr.split(" ")[1]?.split(":");
        if (parts && parts.length >= 2) return `${parts[0]}:${parts[1]}`;
    }
    if (timeStr.includes(":")) {
        const parts = timeStr.split(":");
        return `${parts[0]}:${parts[1]}`;
    }
    return timeStr;
}

export default function CorrectionsPage() {
    const queryClient = useQueryClient();
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const { data: allCorrections, isLoading, isError } = useCorrectionsQuery();

    const processMutation = useMutation({
        mutationFn: async ({ name, action }: { name: string; action: "approve" | "reject" }) => {
            return await processAttendanceCorrection(name, action);
        },
        onSuccess: (_, vars) => {
            toast.success(`Request kehadiran berhasil di-${vars.action === "approve" ? "setujui" : "tolak"}!`);
            queryClient.invalidateQueries({ queryKey: ["corrections-list"] });
            queryClient.invalidateQueries({ queryKey: ["attendance-list"] });
        },
        onError: (err: Error) => {
            toast.error(err.message || "Gagal memproses request");
        },
    });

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
            accessorKey: "attendance_date",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Tanggal" />,
            cell: ({ row }) => (
                <span className="text-sm font-medium">
                    {row.original.attendance_date || row.original.from_date}
                </span>
            ),
        },
        {
            id: "current",
            header: () => <span className="text-xs font-semibold text-muted-foreground">Record Saat Ini</span>,
            cell: ({ row }) => {
                const cur = row.original.current;
                if (!cur) {
                    return (
                        <div className="text-xs text-muted-foreground italic">
                            Belum ada record
                        </div>
                    );
                }
                const curIn = formatTimeOnly(cur.in_time);
                const curOut = formatTimeOnly(cur.out_time);
                return (
                    <div className="flex flex-col gap-0.5 text-xs">
                        <span className="font-medium text-slate-700 dark:text-zinc-300">
                            {cur.status || "Tercatat"}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono">
                            {curIn !== "-" || curOut !== "-" ? `${curIn} - ${curOut}` : "Waktu: -"}
                        </span>
                    </div>
                );
            },
        },
        {
            id: "requested",
            header: () => <span className="text-xs font-semibold text-muted-foreground">Nilai Diminta</span>,
            cell: ({ row }) => {
                const item = row.original;
                const reqStatus = item.status || item.custom_attendance_type || "Present";
                const reqIn = formatTimeOnly(item.new_check_in || item.in_time);
                const reqOut = formatTimeOnly(item.new_check_out || item.out_time);
                return (
                    <div className="flex flex-col gap-0.5 text-xs">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {reqStatus} {item.custom_attendance_type && item.custom_attendance_type !== reqStatus ? `(${item.custom_attendance_type})` : ""}
                        </span>
                        <span className="text-[11px] text-slate-600 dark:text-zinc-400 font-mono">
                            {reqIn !== "-" || reqOut !== "-" ? `${reqIn} - ${reqOut}` : "Waktu: -"}
                        </span>
                    </div>
                );
            },
        },
        {
            accessorKey: "custom_reason",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Alasan" />,
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground max-w-[200px] truncate block" title={row.original.custom_reason || row.original.reason}>
                    {row.original.custom_reason || row.original.reason || "-"}
                </span>
            ),
        },
        {
            id: "correction_status",
            header: () => <span className="text-xs font-semibold text-muted-foreground">Status Koreksi</span>,
            cell: ({ row }) => {
                const rawStatus = row.original.correction_status || row.original.custom_correction_status || (
                    row.original.docstatus === 1 ? "Approved" : row.original.docstatus === 2 ? "Rejected" : "Pending"
                );
                const norm = String(rawStatus).toLowerCase();
                let badge = (
                    <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800">
                        Menunggu
                    </Badge>
                );
                if (norm === "approved" || norm === "disetujui") {
                    badge = (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800">
                            Disetujui
                        </Badge>
                    );
                } else if (norm === "rejected" || norm === "ditolak") {
                    badge = (
                        <Badge variant="destructive">
                            Ditolak
                        </Badge>
                    );
                } else if (norm === "expired" || norm === "kedaluwarsa") {
                    badge = (
                        <Badge variant="outline" className="text-zinc-600 bg-zinc-100 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
                            Kedaluwarsa
                        </Badge>
                    );
                }

                return (
                    <div className="flex flex-col items-start gap-1">
                        {badge}
                        {row.original.correction_deadline && (
                            <span className="text-[10px] text-muted-foreground whitespace-nowrap" title="Batas Waktu Koreksi">
                                Batas: {row.original.correction_deadline}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            id: "actions",
            header: () => <span className="text-xs font-semibold text-muted-foreground">Aksi</span>,
            cell: ({ row }) => {
                const rawStatus = row.original.correction_status || row.original.custom_correction_status || (
                    row.original.docstatus === 1 ? "Approved" : row.original.docstatus === 2 ? "Rejected" : "Pending"
                );
                const norm = String(rawStatus).toLowerCase();
                const isPending = (norm === "pending" || norm === "menunggu") && row.original.docstatus !== 1 && row.original.docstatus !== 2;

                if (!isPending) {
                    return <span className="text-xs text-muted-foreground">-</span>;
                }

                return (
                    <div className="flex items-center gap-1.5">
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border-emerald-200"
                            disabled={processMutation.isPending}
                            onClick={() => processMutation.mutate({ name: row.original.name, action: "approve" })}
                            title="Setujui koreksi kehadiran"
                        >
                            <Check className="h-3.5 w-3.5 mr-1" /> Setujui
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                            disabled={processMutation.isPending}
                            onClick={() => processMutation.mutate({ name: row.original.name, action: "reject" })}
                            title="Tolak koreksi kehadiran"
                        >
                            <X className="h-3.5 w-3.5 mr-1" /> Tolak
                        </Button>
                    </div>
                );
            },
        },
    ], [processMutation]);

    const totalCount = allCorrections?.length || 0;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedCorrections = useMemo(() => {
        if (!allCorrections) return [];
        const start = pagination.pageIndex * pagination.pageSize;
        return allCorrections.slice(start, start + pagination.pageSize);
    }, [allCorrections, pagination]);

    useEffect(() => {
        if (isLoading) {
            toast.loading("Memuat data koreksi...", { id: "corrections-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data koreksi", { id: "corrections-loading" });
            return;
        }
        toast.dismiss("corrections-loading");
    }, [isLoading, isError]);

    if (isLoading && !allCorrections) {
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
        <div className="w-full space-y-6 pb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-bold tracking-tight uppercase">REQUEST KEHADIRAN</h1>
                    <p className="text-muted-foreground text-sm">
                        Tinjau dan proses permohonan koreksi absen dari karyawan.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="gap-2" onClick={() => toast("Fitur Export CSV akan datang")}>
                        <Download className="h-4 w-4" /> Export
                    </Button>
                    <CorrectionModal correctionDeadline={(allCorrections as any)?.correction_deadline} />
                </div>
            </div>

            <DataTableServer
                columns={columns}
                data={paginatedCorrections}
                loading={isLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["employee_name"],
                }}
            />
        </div>
    );
}
