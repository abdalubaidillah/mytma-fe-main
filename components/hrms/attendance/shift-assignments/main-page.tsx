"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { Download, Upload, Trash2, CalendarClock } from "lucide-react";

import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { fetchShiftAssignments, deleteShiftAssignment } from "@/lib/api-hrms";
import { ShiftAssignmentModal } from "./shift-assignment-modal";

function useShiftAssignmentsQuery() {
    return useQuery({
        queryKey: ["shift-assignments-list"],
        queryFn: () => fetchShiftAssignments(),
        placeholderData: (prev: any) => prev,
    });
}

export default function ShiftAssignmentsPage() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
    const queryClient = useQueryClient();

    const { data: allAssignments, isLoading, isError } = useShiftAssignmentsQuery();

    const deleteMutation = useMutation({
        mutationFn: deleteShiftAssignment,
        onSuccess: () => {
            toast.success("Penugasan shift berhasil dihapus");
            queryClient.invalidateQueries({ queryKey: ["shift-assignments-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal menghapus penugasan: ${error.message}`);
        },
    });

    const columns = useMemo<ColumnDef<any>[]>(() => [
        {
            accessorKey: "employee_name",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Nama Karyawan" />,
            cell: ({ row }) => (
                <div className="flex flex-col">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{row.original.employee_name}</span>
                    <span className="text-xs text-muted-foreground">{row.original.employee}</span>
                </div>
            ),
        },
        {
            accessorKey: "shift_type",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Shift" />,
            cell: ({ row }) => <span className="font-medium text-slate-900 dark:text-slate-100">{row.original.shift_type}</span>,
        },
        {
            accessorKey: "start_date",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Periode" />,
            cell: ({ row }) => (
                <span className="text-sm">
                    {row.original.start_date} {row.original.end_date ? `s/d ${row.original.end_date}` : "(Seterusnya)"}
                </span>
            ),
        },
        {
            accessorKey: "status",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
            cell: ({ row }) => (
                <Badge variant={row.original.status === "Active" ? "default" : "secondary"} className={row.original.status === "Active" ? "bg-green-100 text-green-700 hover:bg-green-100" : ""}>
                    {row.original.status}
                </Badge>
            ),
        },
        {
            id: "actions",
            header: "Aksi",
            cell: ({ row }) => (
                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                    <Trash2 
                        className="h-4 w-4 cursor-pointer hover:text-red-600 transition-colors" 
                        onClick={() => {
                            if (confirm(`Apakah Anda yakin ingin menghapus penugasan shift untuk ${row.original.employee_name}?`)) {
                                deleteMutation.mutate(row.original.name);
                            }
                        }}
                    />
                </div>
            ),
        },
    ], [deleteMutation]);

    const safeAssignments = Array.isArray(allAssignments) ? allAssignments : ((allAssignments as any)?.message || []);
    const totalCount = safeAssignments.length || 0;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedAssignments = useMemo(() => {
        if (!safeAssignments.length) return [];
        const start = pagination.pageIndex * pagination.pageSize;
        return safeAssignments.slice(start, start + pagination.pageSize);
    }, [allAssignments, pagination]);

    useEffect(() => {
        if (isLoading) {
            toast.loading("Memuat data penugasan...", { id: "assignments-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data penugasan", { id: "assignments-loading" });
            return;
        }
        toast.dismiss("assignments-loading");
    }, [isLoading, isError]);

    if (isLoading && !allAssignments) {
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
                    <h1 className="text-2xl font-bold tracking-tight uppercase">PENUGASAN SHIFT</h1>
                    <p className="text-muted-foreground text-sm">
                        Kelola penugasan shift harian atau mingguan kepada karyawan.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="gap-2" onClick={() => toast("Fitur Export CSV akan datang")}>
                        <Download className="h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={() => toast("Fitur Import CSV akan datang")}>
                        <Upload className="h-4 w-4" /> Import
                    </Button>
                    <ShiftAssignmentModal />
                </div>
            </div>

            {Object.keys(rowSelection).length > 0 && (
                <div className="bg-muted/50 p-3 rounded-md flex items-center justify-between border">
                    <span className="text-sm font-medium">
                        {Object.keys(rowSelection).length} penugasan dipilih
                    </span>
                    <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setRowSelection({})}>Batal</Button>
                        <Button variant="destructive" size="sm" className="gap-2">
                            <Trash2 className="h-4 w-4" /> Hapus Massal
                        </Button>
                    </div>
                </div>
            )}

            <DataTableServer
                columns={columns}
                data={paginatedAssignments}
                loading={isLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                rowSelection={rowSelection}
                onRowSelectionChange={setRowSelection}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["employee_name"],
                }}
            />
        </div>
    );
}