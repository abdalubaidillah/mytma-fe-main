"use client";

import { Menu, menuSchema } from "@/app/(protected)/admin/manage-menus/page";
import { IconPicker } from "@/components/admin/manage-menus/icon-picker";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Combobox, ComboboxCollection, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList, ComboboxSeparator } from "@/components/ui/combobox-base-ui";
import { Route } from "@/hooks/zustand/use-roles";

export default function EditMenuPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const queryClient = useQueryClient();

    const form = useForm<z.infer<typeof menuSchema>>({
        resolver: zodResolver(menuSchema),
        defaultValues: {
            name: "",
            title: "",
            order: 0,
            icon: null,
            module: null,
            route_id: null,
            parent_id: null,
        },
    });

    // Fetch Menu Details
    const { data: menuData, isLoading: isLoadingMenu } = useQuery({
        queryKey: ["menu-detail", id],
        enabled: !!id,
        queryFn: async () => {
            const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/menus/${id}`);
            if (!res.ok) throw new Error("Failed to fetch menu");
            const result = await res.json();
            return result.data;
        },
    });

    useEffect(() => {
        if (menuData) {
            form.reset({
                name: menuData.name,
                title: menuData.title,
                order: menuData.order,
                icon: menuData.icon ?? "",
                module: menuData.module ?? "",
                route_id: menuData.route_id ?? null,
                parent_id: menuData.parent_id ?? null,
            });
        }
    }, [menuData, form]);

    const { data: routes, isLoading: isLoadingRoutes } = useQuery({
        queryKey: ["all-routes"],
        queryFn: async () => {
            const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/v1/all-routes", {
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json"
                }
            });
            if (!res.ok) return [];

            const result = await res.json();

            return result.data as Route[];
        },
    });

    const { data: menus, isLoading: isLoadingListMenus } = useQuery({
        queryKey: ["menus-list"],
        queryFn: async () => {
            // Fetch simplified menu list for parent selection if possible, otherwise reuse main list
            const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/v1/menus", {
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json"
                }
            });
            if (!res.ok) return [];
            const { data: menus } = await res.json() as { data: Menu[]; };

            // Helper to flatten menus for dropdown if needed, or just use top level?
            // User said: "the parent is based from all the menus that didnt have parent and didnt have route"
            // So we need to filter menus that are potential parents.
            // But getting ALL menus might be safe enough for now. The logic said "didn't have parent" which implies top-level.

            // const flattenMenus = (items: Menu[]): Menu[] => {
            //     let flat: Menu[] = [];
            //     items.forEach(item => {
            //         flat.push(item);
            //         if (item.children) {
            //             flat = flat.concat(flattenMenus(item.children));
            //         }
            //     });
            //     return flat;
            // };

            // Based on user request: "parent is based from all the menus that didnt have parent and didnt have route"
            // This sounds like strict logic: Only top level menus with no route? or just no parent field?
            // "if the menu is parent then it will not have parent and not have route"
            // So we should filter for menus where parent is null and route is null.
            // Assuming the API returns nested structure, top level items have no parent.

            return [
                {
                    value: "level_one",
                    items: menus.filter(m => m.id !== id && !m.parent_id && !m.route_id).map(m => ({
                        value: m.id,
                        label: m.name,
                    })),
                },
                {
                    value: "level_two",
                    items: menus.filter(m => m.id !== id && m.parent_id && !m.route_id).map(m => ({
                        value: m.id,
                        label: m.name,
                    })),
                },
            ];
        },
    });

    const updateMenu = useMutation({
        mutationFn: async (values: z.infer<typeof menuSchema>) => {
            const response = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/menus/${id}`, {
                method: "PATCH",
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    ...values,
                    type: "menu",
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw error;
            }
            return response.json();
        },
        onSuccess: () => {
            toast.success("Menu berhasil diupdate");
            queryClient.invalidateQueries({ queryKey: ["manage-menus"] });
            queryClient.invalidateQueries({ queryKey: ["menus-list"] });
            queryClient.invalidateQueries({ queryKey: ["menu-detail", id] });
            router.push("/admin/manage-menus");
        },
        onError: (error: unknown) => {
            if (error instanceof Error) {
                toast.error(error?.message ?? "Gagal mengupdate menu");
            }
        },
    });

    const onSubmit = (values: z.infer<typeof menuSchema>) => {
        updateMenu.mutate(values);
    };

    if (isLoadingMenu || isLoadingRoutes || isLoadingListMenus) {
        return (
            <div className="flex justify-center items-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="w-1/2">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold tracking-tight">Ubah Menu</h1>
                <Button variant="outline" onClick={() => router.back()}>
                    Kembali
                </Button>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nama Menu</FormLabel>
                                <FormControl>
                                    <Input placeholder="nama-menu" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Judul Menu</FormLabel>
                                <FormControl>
                                    <Input placeholder="Judul Menu" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="order"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Urutan</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} min="1" onChange={(e) => field.onChange(Number(e.target.value))} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="icon"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Icon</FormLabel>
                                <FormControl>
                                    <IconPicker value={field.value ?? ""} onChange={field.onChange} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="module"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Module (Opsional)</FormLabel>
                                <FormControl>
                                    <Input placeholder="Nama module" {...field} value={field.value ?? ""} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Controller
                        name="route_id"
                        control={form.control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="menu-route-id">
                                    Route (Opsional)
                                </FieldLabel>
                                <Combobox
                                    items={routes}
                                    itemToStringLabel={(item: Route) => item.name}
                                    itemToStringValue={(item: Route) => item.id}
                                    value={(routes && routes.find(r => r.id === field.value)) ?? null}
                                    onValueChange={(value) => {
                                        field.onChange(value?.id ?? null);
                                    }}
                                >
                                    <ComboboxInput id="menu-route-id" placeholder="Pilih route" />
                                    <ComboboxContent>
                                        <ComboboxEmpty>Route tidak ditemukan</ComboboxEmpty>
                                        <ComboboxList>
                                            {(item) => (
                                                <ComboboxItem key={item.id} value={item}>
                                                    {item.name}
                                                </ComboboxItem>
                                            )}
                                        </ComboboxList>
                                    </ComboboxContent>
                                </Combobox>
                                {fieldState.invalid && (
                                    <FieldError errors={[fieldState.error]} />
                                )}
                            </Field>
                        )}
                    />
                    <Controller
                        name="parent_id"
                        control={form.control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="menu-parent-id">
                                    Parent (Opsional)
                                </FieldLabel>
                                <Combobox
                                    items={menus}
                                    value={(menus && menus.find(m => m.items.find(i => i.value === field.value))?.items.find(i => i.value === field.value)) ?? null}
                                    onValueChange={(value) => {
                                        field.onChange(value?.value ?? null);
                                    }}
                                >
                                    <ComboboxInput id="menu-parent-id" placeholder="Pilih parent" />
                                    <ComboboxContent>
                                        <ComboboxEmpty>Parent tidak ditemukan</ComboboxEmpty>
                                        <ComboboxList>
                                            {(group, index) => (
                                                <ComboboxGroup key={group.value} items={group.items}>
                                                    <ComboboxLabel>{group.value === "level_one" ? "Level 1" : "Level 2"}</ComboboxLabel>
                                                    <ComboboxCollection>
                                                        {(item) => (
                                                            <ComboboxItem key={item.value} value={item}>
                                                                {item.label}
                                                            </ComboboxItem>
                                                        )}
                                                    </ComboboxCollection>
                                                    {menus && index < menus.length - 1 && <ComboboxSeparator />}
                                                </ComboboxGroup>
                                            )}
                                        </ComboboxList>
                                    </ComboboxContent>
                                </Combobox>
                                {fieldState.invalid && (
                                    <FieldError errors={[fieldState.error]} />
                                )}
                            </Field>
                        )}
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="submit" disabled={updateMenu.isPending}>
                            {updateMenu.isPending && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Simpan
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}
