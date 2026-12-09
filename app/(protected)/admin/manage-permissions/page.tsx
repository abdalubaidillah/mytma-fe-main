"use client";

import AddPermissionModal from "@/components/admin/manage-permissions/add-modal";
import ManagePermissionsTable from "@/components/admin/manage-permissions/table";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { PaginationState } from "@tanstack/react-table";
import { Route } from "@/hooks/zustand/use-roles";
import { CompiledFilters } from "@/components/ui/data-table-server";

export interface Permission {
    id: string;
    name: string;
    display_name: string;
    description: string;
    guard_name: string;
    route: {
        data: Route;
    };
}

export interface Meta {
    include: string[];
    pagination: {
        total: number;
        count: number;
        per_page: number;
        current_page: number;
        total_pages: number;
    };
}

export interface PermissionResult {
    data: Permission[];
    meta: Meta;
}

export const permissionSchema = z.object({
    name: z
        .string()
        .min(1, "Mohon isi nama permission"),
    display_name: z
        .string()
        .min(1, "Mohon isi nama display permission"),
    description: z
        .string()
        .max(50, "Maksimal deskripsi untuk permission adalah 50 karakter")
        .optional(),
    guard_name: z.
        string(),
    route: z.object({
        method: z
            .string()
            .min(1, "Mohon isi method route"),
        path: z
            .string()
            .min(1, "Mohon isi path route")
            .transform((value) => value.trim().startsWith("/") ? value.trim() : `/${value.trim()}`),
        is_active: z.boolean(),
        is_public: z.boolean(),
    }),
});

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"];

export default function ManagePermissionsPage() {
    const [openModalAdd, setOpenModalAdd] = useState<boolean>(false);
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<CompiledFilters>({
        search: "",
        searchType: "column",
        searchColumn: ["name", "display_name"],
        filters: {},
    });
    const debounceRef = useRef<NodeJS.Timeout | null>(null);


    const { data, isLoading, isFetching } = useQuery({
        queryKey: ["manage-permissions", pagination, filters],
        queryFn: async () => {
            const page = pagination.pageIndex + 1;
            const limit = pagination.pageSize;

            const params = new URLSearchParams({
                page: page.toString(),
                limit: limit.toString(),
                include: "route",
                search: Object.keys(filters.filters).length
                    ? Object.keys(filters.filters)
                        .map((key) => `${key}:${filters.filters[key]}`)
                        .join(";")
                    : "",
            });

            const get_data = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/permissions?${params.toString()}`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-type": "application/json",
                }
            });

            if (!get_data.ok) {
                toast.error("Tidak dapat mengambil data permissions");
            }

            const result = await get_data.json() as PermissionResult;

            return result;
        }
    });

    return (
        <div>
            <div className="w-full flex justify-end">
                <Button onClick={() => setOpenModalAdd(true)}>Tambah permission</Button>
            </div>

            <ManagePermissionsTable
                data={data?.data ?? []}
                loading={isLoading || isFetching}
                pagination={pagination}
                onPaginationChange={setPagination}
                pageCount={data?.meta?.pagination?.total_pages ?? 0}
                rowCount={data?.meta?.pagination?.total ?? 0}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["name", "display_name"],
                    label: ["name", "display_name"],
                }}
                onFilterChange={(filters: CompiledFilters) => {
                    if (debounceRef.current) {
                        clearTimeout(debounceRef.current);
                    }

                    debounceRef.current = setTimeout(() => {
                        setFilters(filters);
                    }, 1000);
                }}
            />

            <AddPermissionModal
                open={openModalAdd}
                onOpenChange={() => setOpenModalAdd(false)}
            />
        </div>
    );
}
