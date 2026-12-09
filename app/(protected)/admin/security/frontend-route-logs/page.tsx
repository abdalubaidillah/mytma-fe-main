"use client";

import { useQuery } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useRef, useEffect } from "react";
import { format } from "date-fns";
import { toast } from "sonner";

import { CompiledFilters, DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";

interface FrontendRouteLogs {
    id: string,
    user: {
        id: number,
        name: string,
        email: string;
    },
    path: string,
    route_name: string | null,
    ip_address: string,
    duration: string | null,
    accessed_at: string;
}

interface Meta {
    include: string[];
    pagination: {
        total: number;
        count: number;
        per_page: number;
        current_page: number;
        total_pages: number;
    };
}

export interface FrontendRouteLogsResult {
    data: FrontendRouteLogs[];
    meta: Meta;
}

const useFrontendRouteLogsQuery = (pageIndex: number, pageSize: number, tableFilters: CompiledFilters) => {
    return useQuery({
        queryKey: ["frontend-route-logs", pageIndex, pageSize, tableFilters],
        queryFn: async () => {
            const page = pageIndex + 1;
            const searchParts: string[] = [];

            const searchBarCols = tableFilters?.searchColumn || [];

            if (tableFilters?.search && searchBarCols.length > 0) {
                const orGroup = searchBarCols
                    .map((col: string) => `${col}:${tableFilters.search}`)
                    .join(",");

                if (orGroup) searchParts.push(orGroup);
            }

            if (tableFilters?.filters) {
                Object.entries(tableFilters.filters).forEach(([key, val]) => {
                    if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
                        return;
                    }

                    if (searchBarCols.includes(key)) {
                        return;
                    }

                    if (Array.isArray(val)) {
                        searchParts.push(`${key}:${val.join(",")}`);
                    } else {
                        searchParts.push(`${key}:${val}`);
                    }
                });
            }

            const queryStr = searchParts.join(";");
            const searchQuery = queryStr ? `&search=${queryStr}&searchJoin=and` : "";

            const get_data = await fetch(`/api/v1/frontend-route-logs?page=${page}&limit=${pageSize}&orderBy=accessed_at&sortedBy=desc${searchQuery}`);

            if (!get_data.ok) {
                toast.error("Tidak dapat mengambil data frontend route logs");
            }

            const result = await get_data.json() as FrontendRouteLogsResult;

            return result;
        },
        placeholderData: (prev) => prev,
    });
};

export default function FrontendRouteLogsPage() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<CompiledFilters>({
        search: "",
        searchType: "column",
        searchColumn: ["user.name", "path"],
        filters: {},
    });

    const {
        data,
        isLoading,
        isError,
        isFetching,
    } = useFrontendRouteLogsQuery(pagination.pageIndex, pagination.pageSize, filters);

    const tableLoading = isLoading || isFetching;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Loading...", { id: "logs-loading" });
            return;
        }

        if (isError) {
            toast.error("Gagal mengambil data frontend route logs", { id: "logs-loading" });
            return;
        }

        toast.dismiss("logs-loading");
    }, [tableLoading, isError]);

    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    const onFiltersChange = (newFilters: CompiledFilters) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            setFilters(newFilters);
        }, 1000);
    };

    const columns: ColumnDef<FrontendRouteLogs>[] = [
        {
            accessorKey: "accessed_at",
            meta: { title: "Accessed At" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Accessed At" />
            ),
            cell: ({ getValue }) => {
                const value = getValue() as string;

                if (!value) return "N/A";

                return format(new Date(value), "dd MMM yyyy, HH:mm:ss");
            },
        },
        {
            accessorKey: "user.name",
            id: "user.name",
            meta: { title: "User" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="User" />
            ),
            cell: ({ getValue }) => {
                const value = getValue() as string;

                if (!value) return "System";

                return <span className="font-medium">{value}</span>;
            },
        },
        {
            accessorKey: "path",
            meta: { title: "Path" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Path" />
            ),
            cell: ({ getValue }) => getValue() as string,
        },
        {
            accessorKey: "route_name",
            meta: { title: "Route Name" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Route Name" />
            ),
            cell: ({ getValue }) => getValue() as string,
        },
        {
            accessorKey: "ip_address",
            meta: { title: "IP Address" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="IP Address" />
            ),
            cell: ({ getValue }) => getValue() as string,
        },
    ];

    const filterOptions = [
        {
            key: "path",
            title: "Path",
            type: "search",
        },
        {
            key: "accessed_at",
            title: "Timestamp",
            type: "date",
        }
    ];

    return (
        <div className="w-full space-y-4">
            <DataTableServer
                columns={columns}
                data={data?.data ?? []}
                loading={tableLoading}
                pageCount={data?.meta?.pagination?.total_pages ?? 0}
                rowCount={data?.meta?.pagination?.total ?? 0}
                pagination={pagination}
                onPaginationChange={setPagination}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["user.name"],
                    label: ["User"],
                }}
                filter={filterOptions}
                onFiltersChange={onFiltersChange}
            />
        </div>
    );
}