"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { Download, Upload, Trash2, Eye } from "lucide-react";

import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchShifts, deleteShift } from "@/lib/api-hrms";
import { ShiftModal } from "./shift-modal";

function useShiftsQuery() {
    return useQuery({
        queryKey: ["shifts-list"],
        queryFn: () => fetchShifts(),
        placeholderData: (prev) => prev,
    });
}

export default function ShiftsPage() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
    const queryClient = useQueryClient();

    const { data: allShifts, isLoading, isError } = useShiftsQuery();

    const deleteMutation = useMutation({
        mutationFn: deleteShift,
        onSuccess: () => {
            toast.success("Shift berhasil dihapus");
            queryClient.invalidateQueries({ queryKey: ["shifts-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal menghapus shift: ${error.message}`);
        },
    });

    const columns = useMemo<ColumnDef<any>[]>(() => [
        {
            accessorKey: "name",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Nama Shift" />,
            cell: ({ row }) => <span className="font-medium text-slate-900 dark:text-slate-100">{row.original.name}</span>,
        },
        {
            accessorKey: "start_time",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Jam Mulai" />,
            cell: ({ row }) => <span className="font-mono text-sm">{row.original.start_time}</span>,
        },

        {
            accessorKey: "late_entry_grace_period",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Grace Period" />,
            cell: ({ row }) => <span>{row.original.late_entry_grace_period || 0} Menit</span>,
        },
        {
            id: "actions",
            header: "Aksi",
            cell: ({ row }) => (
                <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                    <ShiftModal shift={row.original} />
                    <Trash2 
                        className="h-4 w-4 cursor-pointer hover:text-red-600 transition-colors" 
                        onClick={() => {
                            if (confirm(`Apakah Anda yakin ingin menghapus shift ${row.original.name}?`)) {
                                deleteMutation.mutate(row.original.name);
                            }
                        }}
                    />
                </div>
            ),
        },
    ], [deleteMutation]);

    const totalCount = allShifts?.length || 0;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedShifts = useMemo(() => {
        if (!allShifts) return [];
        const start = pagination.pageIndex * pagination.pageSize;
        return allShifts.slice(start, start + pagination.pageSize);
    }, [allShifts, pagination]);

    useEffect(() => {
        if (isLoading) {
            toast.loading("Memuat data shift...", { id: "shifts-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data shift", { id: "shifts-loading" });
            return;
        }
        toast.dismiss("shifts-loading");
    }, [isLoading, isError]);

    if (isLoading && !allShifts) {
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
        <div className="w-full space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-bold tracking-tight uppercase">SHIFT</h1>
                    <p className="text-muted-foreground text-sm">
                        Kelola tipe jadwal jam kerja dan toleransi keterlambatan.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="gap-2" onClick={() => toast("Fitur Export CSV akan datang")}>
                        <Download className="h-4 w-4" /> Export
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={() => toast("Fitur Import CSV akan datang")}>
                        <Upload className="h-4 w-4" /> Import
                    </Button>
                    <ShiftModal />
                </div>
            </div>

            {Object.keys(rowSelection).length > 0 && (
                <div className="bg-muted/50 p-3 rounded-md flex items-center justify-between border">
                    <span className="text-sm font-medium">
                        {Object.keys(rowSelection).length} shift dipilih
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
                data={paginatedShifts}
                loading={isLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                rowSelection={rowSelection}
                onRowSelectionChange={setRowSelection}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["name"],
                }}
            />
        </div>
    );
}