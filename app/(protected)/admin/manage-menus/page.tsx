"use client";

import * as React from "react";

import ManageMenusTable from "@/components/admin/manage-menus/table";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import z from "zod";
import { Route } from "@/hooks/zustand/use-roles";

export interface Menu {
    id: string;
    type: string;
    name: string;
    title: string;
    parent_id: string | null;
    order: number;
    icon: string | null;
    route_id: string | null;
    route?: {
        data: Route;
    };
    module: string | null;
    children?: {
        data: Menu[];
    };
}

export interface MenuResult {
    data: Menu[];
}

export const menuSchema = z.object({
    name: z.string().min(1, "Mohon isi nama menu"),
    title: z.string().min(1, "Mohon isi judul menu"),
    order: z.number().min(1, "Urutan minimal 1"),
    icon: z.string().nullish(),
    module: z.string().nullish(),
    route_id: z.string().nullish(),
    parent_id: z.string().nullish(),
});

export default function ManageMenusPage() {
    const router = useRouter();

    const { data, isLoading, isFetching } = useQuery({
        queryKey: ["manage-menus"],
        queryFn: async () => {
            const get_data = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/menus?include=children,route`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-type": "application/json",
                }
            });

            if (!get_data.ok) {
                toast.error("Tidak dapat mengambil data menus");

                throw new Error(String(get_data.status));
            }

            const { data: menus } = await get_data.json() as MenuResult;

            if (!menus) return [];

            const menuMap = new Map<string, Menu>();

            // Clone and map items
            menus.forEach(item => {
                menuMap.set(item.id, { ...item, children: { data: [] } });
            });

            const rootMenus: Menu[] = [];

            menus.forEach(item => {
                const menuItem = menuMap.get(item.id)!;
                if (item.parent_id) {
                    const parent = menuMap.get(item.parent_id);
                    if (parent) {
                        if (!parent.children) {
                            parent.children = { data: [] };
                        }
                        parent.children.data.push(menuItem);
                    } else {
                        // Fallback for missing parent (should typically be root)
                        rootMenus.push(menuItem);
                    }
                } else {
                    rootMenus.push(menuItem);
                }
            });

            return rootMenus;
        },
    });

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold tracking-tight">Manage Menus</h1>
                <Button onClick={() => router.push("/admin/manage-menus/add")}>
                    Tambah Menu
                </Button>
            </div>

            <ManageMenusTable
                data={data ?? []}
                loading={isLoading || isFetching}
            />
        </div>
    );
}
