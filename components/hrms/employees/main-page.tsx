"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useRef, useEffect, useMemo } from "react";
import { toast } from "sonner";
import Link from "next/link"; // <-- Ditambahkan untuk routing

import { Card, CardContent } from "@/components/ui/card";
import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
// import { CreateEmployeeModal } from "./create-employee-modal"; <-- Baris ini sudah dihapus
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    Plus,
    Eye,
    Pencil,
    UserX,
    UserCheck,
    Download,
    Trash2,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import useProfile from "@/hooks/zustand/use-profile";
import {
    fetchEmployees,
    updateEmployee,
    deleteEmployee,
    type Employee,
} from "@/lib/api-hrms";

// ─── Hook: Employees ─────────────────────────────────────────────────

function useEmployeesQuery() {
    return useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
        placeholderData: (prev) => prev,
    });
}

// ─── Main Component ──────────────────────────────────────────────────

export default function MainPageEmployees() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const searchParam = searchParams.get("search") || searchParams.get("q") || "";

    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<any>(() => {
        if (searchParam) {
            return {
                search: searchParam,
                searchType: "column",
                filters: { employee_name: searchParam },
            };
        }
        return {};
    });

    useEffect(() => {
        if (searchParam) {
            setFilters({
                search: searchParam,
                searchType: "column",
                filters: { employee_name: searchParam },
            });
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }
    }, [searchParam]);

    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

    const queryClient = useQueryClient();

    const deleteMutation = useMutation({
        mutationFn: deleteEmployee,
        onSuccess: async () => {
            toast.success("Karyawan berhasil dihapus");
            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal menghapus karyawan: ${error.message}`);
        },
    });

    const deactivateMutation = useMutation({
        mutationFn: (id: string) => updateEmployee(id, "Inactive"),
        onSuccess: async () => {
            toast.success("Status karyawan berhasil dinonaktifkan");
            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal menonaktifkan karyawan: ${error.message}`);
        },
    });

    const activateMutation = useMutation({
        mutationFn: (id: string) => updateEmployee(id, "Active"),
        onSuccess: async () => {
            toast.success("Status karyawan berhasil diaktifkan");
            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal mengaktifkan karyawan: ${error.message}`);
        },
    });

    const bulkDeleteMutation = useMutation({
        mutationFn: async (ids: string[]) => {
            for (const id of ids) {
                await deleteEmployee(id);
            }
        },
        onSuccess: async () => {
            toast.success("Karyawan terpilih berhasil dihapus");
            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal menghapus karyawan: ${error.message}`);
        },
    });

    const bulkDeactivateMutation = useMutation({
        mutationFn: async (ids: string[]) => {
            for (const id of ids) {
                await updateEmployee(id, "Inactive");
            }
        },
        onSuccess: async () => {
            toast.success("Karyawan terpilih berhasil dinonaktifkan");
            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal menonaktifkan karyawan: ${error.message}`);
        },
    });

    const bulkActivateMutation = useMutation({
        mutationFn: async (ids: string[]) => {
            for (const id of ids) {
                await updateEmployee(id, "Active");
            }
        },
        onSuccess: async () => {
            toast.success("Karyawan terpilih berhasil diaktifkan");
            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });
            setRowSelection({});
        },
        onError: (error: Error) => {
            toast.error(`Gagal mengaktifkan karyawan: ${error.message}`);
        },
    });

    const { isLoading: profileLoading, hasHydrated } = useProfile();

    const {
        data: allEmployees,
        isLoading,
        isFetching,
        isError,
    } = useEmployeesQuery();

    const employees = useMemo(() => {
        if (!allEmployees) return [];

        let filtered = [...allEmployees];

        // Apply search filter
        if (filters?.search && filters?.searchType === "column") {
            const searchValue = (
                filters.filters?.employee_name || ""
            ).toLowerCase();
            if (searchValue) {
                filtered = filtered.filter((e) =>
                    e.employee_name?.toLowerCase().includes(searchValue)
                );
            }
        }

        // Apply status filter
        if (filters?.filters?.status) {
            const statusVal = filters.filters.status;
            if (Array.isArray(statusVal) && statusVal.length > 0) {
                filtered = filtered.filter((e) =>
                    statusVal.includes(e.status)
                );
            }
        }

        return filtered;
    }, [allEmployees, filters]);

    // Client-side pagination over filtered data
    const totalCount = employees.length;
    const pageCount = Math.max(
        1,
        Math.ceil(totalCount / pagination.pageSize)
    );
    const paginatedEmployees = useMemo(() => {
        const start = pagination.pageIndex * pagination.pageSize;
        return employees.slice(start, start + pagination.pageSize);
    }, [employees, pagination]);

    const loading = profileLoading || !hasHydrated;
    const tableLoading = loading || isLoading || isFetching;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Memuat data karyawan...", {
                id: "employees-loading",
            });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data karyawan", {
                id: "employees-loading",
            });
            return;
        }
        toast.dismiss("employees-loading");
    }, [tableLoading, isError]);

    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    const onFiltersChange = (newFilters: any) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }
        debounceRef.current = setTimeout(() => {
            setFilters(newFilters);
            // Reset to first page on filter change
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            setRowSelection({}); // Reset selection on filter
        }, 500);
    };

    const handleExportCSV = () => {
        toast.success("Mengekspor data ke CSV...");

        const escapeCSV = (val: any) => {
            if (val == null) return "";
            const str = String(val);
            if (str.includes(",") || str.includes('"') || str.includes("\n")) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        const headers = ["ID", "Nama", "Jabatan", "Departemen", "Status", "Gender", "Date of Birth", "Date of Joining"];
        const csvContent = [
            headers.join(","),
            ...employees.map(e => [
                escapeCSV(e.name),
                escapeCSV(e.employee_name),
                escapeCSV(e.designation),
                escapeCSV(e.department),
                escapeCSV(e.status),
                escapeCSV(e.gender || "Male"),
                escapeCSV(e.date_of_birth || "1990-01-01"),
                escapeCSV(e.date_of_joining || new Date().toISOString().split("T")[0])
            ].join(","))
        ].join("\n");

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "employees_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };



    // ─── Helpers ──────────────────────────────────────────────────────

    const getInitials = (name: string) => {
        return name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
    };

    const getStatusBadge = (status: string) => {
        const map: Record<string, { dotColor: string; label: string }> = {
            Active: { dotColor: "bg-emerald-500", label: "AKTIF" },
            Inactive: { dotColor: "bg-gray-400", label: "NON-AKTIF" },
            Suspended: { dotColor: "bg-orange-500", label: "SUSPENDED" },
            Left: { dotColor: "bg-red-500", label: "KELUAR" },
        };
        const s = map[status] || { dotColor: "bg-gray-400", label: status };
        return (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                <span
                    className={`h-2 w-2 rounded-full ${s.dotColor}`}
                />
                <span
                    className={
                        status === "Active"
                            ? "text-emerald-600"
                            : status === "Left"
                                ? "text-red-600"
                                : "text-muted-foreground"
                    }
                >
                    {s.label}
                </span>
            </span>
        );
    };

    // ─── Columns ──────────────────────────────────────────────────────

    const columns: ColumnDef<any>[] = [
        {
            id: "select",
            header: ({ table }) => (
                <Checkbox
                    checked={table.getIsAllPageRowsSelected()}
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="Select all"
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Select row"
                />
            ),
            enableSorting: false,
            enableHiding: false,
        },
        {
            accessorKey: "employee_name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama" />
            ),
            cell: ({ row }) => {
                const emp = row.original;
                return (
                    <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 bg-zinc-200 dark:bg-zinc-700">
                            <AvatarFallback className="text-xs font-semibold bg-zinc-200 dark:bg-zinc-700">
                                {getInitials(
                                    emp.employee_name || "?"
                                )}
                            </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">
                            {emp.employee_name}
                        </span>
                    </div>
                );
            },
        },
        {
            accessorKey: "name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="ID" />
            ),
            cell: ({ row }) => (
                <span className="text-muted-foreground">
                    {row.original.name}
                </span>
            ),
        },
        {
            accessorKey: "designation",
            header: ({ column }) => (
                <DataTableColumnHeader
                    column={column}
                    title="Jabatan"
                />
            ),
            cell: ({ row }) => (
                <span>{row.original.designation || "-"}</span>
            ),
        },
        {
            accessorKey: "department",
            header: ({ column }) => (
                <DataTableColumnHeader
                    column={column}
                    title="Departemen"
                />
            ),
            cell: ({ row }) => (
                <span>{row.original.department || "-"}</span>
            ),
        },
        {
            accessorKey: "status",
            header: ({ column }) => (
                <DataTableColumnHeader
                    column={column}
                    title="Status"
                />
            ),
            cell: ({ row }) => getStatusBadge(row.original.status),
        },
        {
            id: "actions",
            header: () => (
                <span className="text-xs text-muted-foreground">
                    Aksi
                </span>
            ),
            cell: ({ row }) => {
                const emp = row.original;
                return (
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:text-zinc-900 dark:text-zinc-50 dark:hover:text-zinc-100"
                            onClick={() => router.push(`/hrms/employees/${emp.name}`)}
                            title="Lihat Detail"
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-900/20"
                            onClick={() => router.push(`/hrms/employees/edit/${emp.name}`)}
                            title="Edit"
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>
                        {emp.status === "Inactive" ? (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-900/20"
                                title="Aktifkan"
                                onClick={() => {
                                    if (confirm(`Aktifkan karyawan ${emp.employee_name}?`)) {
                                        activateMutation.mutate(emp.name);
                                    }
                                }}
                            >
                                <UserCheck className="h-4 w-4" />
                            </Button>
                        ) : (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:text-orange-600 hover:bg-orange-50 dark:hover:text-orange-400 dark:hover:bg-orange-900/20"
                                title="Nonaktifkan"
                                onClick={() => {
                                    if (confirm(`Nonaktifkan karyawan ${emp.employee_name}?`)) {
                                        deactivateMutation.mutate(emp.name);
                                    }
                                }}
                            >
                                <UserX className="h-4 w-4" />
                            </Button>
                        )}

                    </div>
                );
            },
        },
    ];

    const filterOptions = [
        {
            key: "status",
            title: "Status",
            type: "facet",
            options: [
                { label: "Aktif", value: "Active" },
                { label: "Non-Aktif", value: "Inactive" },
                { label: "Keluar", value: "Left" },
                { label: "Suspended", value: "Suspended" },
            ],
        },
    ];

    // ─── Loading State ────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }

    // ─── Render ───────────────────────────────────────────────────────

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight uppercase">
                        Karyawan
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Kelola data dan informasi karyawan anda
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="gap-2" onClick={handleExportCSV}>
                        <Download className="h-4 w-4" />
                        Export
                    </Button>
                    {/* Tombol yang sudah diganti menjadi Link */}
                    <Link href="/hrms/employees/create">
                        <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2">
                            <Plus className="h-4 w-4" />
                            Tambah karyawan
                        </Button>
                    </Link>
                </div>
            </div>

            {Object.keys(rowSelection).length > 0 && (() => {
                const selectedIndices = Object.keys(rowSelection).filter(k => rowSelection[k]);
                const selectedIds = selectedIndices.map(idx => paginatedEmployees[parseInt(idx)].name);
                const hasInactive = selectedIndices.some(idx => paginatedEmployees[parseInt(idx)].status === "Inactive");

                return (
                    <div className="bg-muted/50 p-3 rounded-md flex items-center justify-between border">
                        <span className="text-sm font-medium">
                            {selectedIndices.length} karyawan dipilih
                        </span>
                        <div className="flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setRowSelection({})}>Batal</Button>
                            {hasInactive ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-2 text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                                    disabled={bulkActivateMutation.isPending}
                                    onClick={() => {
                                        if (confirm(`Aktifkan ${selectedIds.length} karyawan?`)) {
                                            bulkActivateMutation.mutate(selectedIds);
                                        }
                                    }}
                                >
                                    <UserCheck className="h-4 w-4" />
                                    {bulkActivateMutation.isPending ? "Memproses..." : "Aktifkan"}
                                </Button>
                            ) : (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                                    disabled={bulkDeactivateMutation.isPending}
                                    onClick={() => {
                                        if (confirm(`Nonaktifkan ${selectedIds.length} karyawan?`)) {
                                            bulkDeactivateMutation.mutate(selectedIds);
                                        }
                                    }}
                                >
                                    <UserX className="h-4 w-4" />
                                    {bulkDeactivateMutation.isPending ? "Memproses..." : "Nonaktifkan"}
                                </Button>
                            )}
                        </div>
                    </div>
                );
            })()}

            {/* Data Table */}
            <DataTableServer
                columns={columns}
                data={paginatedEmployees}
                loading={tableLoading}
                pageCount={pageCount}
                rowCount={totalCount}
                pagination={pagination}
                onPaginationChange={setPagination}
                rowSelection={rowSelection}
                onRowSelectionChange={setRowSelection}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["employee_name"],
                    label: ["Cari karyawan..."],
                }}
                filter={filterOptions}
                onFiltersChange={(f) => onFiltersChange(f)}
                initialColumnFilters={searchParam ? [{ id: "employee_name", value: searchParam }] : undefined}
                getRowClassName={(record) => {
                    if (searchParam && record.employee_name?.toLowerCase().includes(searchParam.toLowerCase())) {
                        return "animate-sret-kedip [&>td:first-child]:border-l-2 [&>td:first-child]:border-foreground/30";
                    }
                    return undefined;
                }}
            />
        </div>
    );
}