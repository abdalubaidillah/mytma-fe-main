"use client";

import ManageRolesTable from "@/components/admin/manage-roles/table";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { PaginationState } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { CompiledFilters } from "@/components/ui/data-table-server";

export interface Role {
    type: string;
    id: string;
    name: string;
    display_name: string;
    description: string;
    guard_name: string;
}

export interface Meta {
    include: string[];
    pagination: {
        total: number;
        count: number;
        per_page: number;
        current_page: number;
        total_pages: number;
        links: unknown[];
    };
}

export interface RoleResult {
    data: Role[];
    meta: Meta;
}

export const roleSchema = z.object({
    name: z
        .string()
        .min(1, "Mohon isi nama role")
        .max(100, "Maksimal nama role adalah 100 karakter"),
    display_name: z
        .string()
        .min(1, "Mohon isi nama display role")
        .max(100, "Maksimal nama role adalah 100 karakter"),
    description: z
        .string()
        .max(255, "Maksimal deskripsi untuk role adalah 255 karakter")
        .optional(),
    permissions: z.array(z.string()),
    menu_ids: z.array(z.string()),
    landing_page: z.string().optional().nullable(),
});

export default function ManageRolesPage() {
    const router = useRouter();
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
        queryKey: ["manage-roles", pagination, filters],
        queryFn: async () => {
            const page = pagination.pageIndex + 1;
            const limit = pagination.pageSize;

            const params = new URLSearchParams({
                page: page.toString(),
                limit: limit.toString(),
                search: Object.keys(filters.filters).length
                    ? Object.keys(filters.filters)
                        .map((key) => `${key}:${filters.filters[key]}`)
                        .join(";")
                    : "",
            });

            const get_data = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/roles?${params.toString()}`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-type": "application/json",
                }
            });

            if (!get_data.ok) {
                toast.error("Tidak dapat mengambil data roles");

                throw new Error(String(get_data.status));
            }

            const result = await get_data.json() as RoleResult;

            return result;
        }
    });

    return (
        <div>
            <div className="w-full flex justify-end">
                <Button onClick={() => router.push("/admin/manage-roles/add")}>Tambah role</Button>
            </div>

            <ManageRolesTable
                data={data?.data ?? []}
                loading={isLoading || isFetching}
                pagination={pagination}
                onPaginationChange={setPagination}
                pageCount={data?.meta?.pagination?.total_pages ?? 0}
                rowCount={data?.meta?.pagination?.total ?? 0}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["name", "display_name"],
                    label: ["name", "display name"],
                }}
                onFiltersChange={(filters: CompiledFilters) => {
                    if (debounceRef.current) {
                        clearTimeout(debounceRef.current);
                    }

                    debounceRef.current = setTimeout(() => {
                        setFilters(filters);
                    }, 1000);
                }}
            />
        </div>
    );
}