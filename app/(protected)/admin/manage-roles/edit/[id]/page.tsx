"use client";

import { Role, roleSchema } from "@/app/(protected)/admin/manage-roles/page";
import { Permission, PermissionResult } from "@/app/(protected)/admin/manage-permissions/page";
import { Menu, MenuResult } from "@/app/(protected)/admin/manage-menus/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PermissionSelector } from "@/components/admin/manage-roles/permission-selector";
import { MenuSelector } from "@/components/admin/manage-roles/menu-selector";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupText, InputGroupTextarea } from "@/components/ui/input-group";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { useEffect, useMemo } from "react";
import { isAPIInsertError } from "@/types/api-insert-error";

interface RoleDetail extends Role {
    permissions: { data: Permission[]; };
    menus: { data: Menu[]; };
    landing_page?: string | number | null;
}

export default function EditRolePage() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    const form = useForm<z.infer<typeof roleSchema>>({
        resolver: zodResolver(roleSchema),
        defaultValues: {
            name: "",
            display_name: "",
            description: "",
            permissions: [],
            menu_ids: [],
            landing_page: "",
        },
    });

    const watchedPermissions = useWatch({ control: form.control, name: "permissions" });
    const selectedPermissions = useMemo(() => watchedPermissions || [], [watchedPermissions]);
    const currentLandingPage = useWatch({ control: form.control, name: "landing_page" });

    const { data: roleData, isLoading: isLoadingRole } = useQuery({
        queryKey: ["role", id],
        queryFn: async () => {
            const response = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/roles/${id}?include=permissions,menus`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-type": "application/json",
                },
                cache: "no-store" // Forces Next.js to bypass its fetch cache
            });

            if (!response.ok) {
                throw new Error(String(response.status));
            }

            const { data } = await response.json();

            return data as RoleDetail;
        },
        enabled: !!id,
        refetchOnMount: "always" // Forces React Query to pull fresh data every time you open the page
    });

    const { data: list_permissions, isLoading: isLoadingPermissions } = useQuery({
        queryKey: ["permissions"],
        queryFn: async () => {
            const get_data = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/all-permissions?include=route`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-type": "application/json",
                },
                cache: "no-store"
            });

            if (!get_data.ok) {
                toast.error("Tidak dapat mengambil data permissions");
                throw new Error(String(get_data.status));
            }

            const { data: data_permissions } = await get_data.json() as PermissionResult;

            return data_permissions.map((permission) => ({
                value: String(permission.id),
                label: permission.display_name,
                path: permission.route?.data?.path,
            }));
        },
        refetchOnMount: "always"
    });

    const { data: list_menus, isLoading: isLoadingMenus } = useQuery({
        queryKey: ["menus-list-tree"],
        queryFn: async () => {
            const get_data = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/menus?include=route,children`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-type": "application/json",
                },
                cache: "no-store"
            });

            if (!get_data.ok) {
                toast.error("Tidak dapat mengambil data menus");
                throw new Error(String(get_data.status));
            }

            const { data: menus } = await get_data.json() as MenuResult;

            if (!menus) return [];

            const menuMap = new Map<string, Menu>();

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
                        rootMenus.push(menuItem);
                    }
                } else {
                    rootMenus.push(menuItem);
                }
            });

            return rootMenus;
        },
        refetchOnMount: "always"
    });

    useEffect(() => {
        if (roleData) {
            form.reset({
                name: roleData.name,
                display_name: roleData.display_name,
                description: roleData.description ?? "",
                permissions: roleData.permissions?.data?.map(p => String(p.id)) ?? [],
                menu_ids: roleData.menus?.data?.map(m => String(m.id)) ?? [],
                landing_page: roleData.landing_page ? String(roleData.landing_page) : "",
            });
        }
    }, [roleData, form]);

    useEffect(() => {
        if (!roleData) return;
        if (currentLandingPage && !selectedPermissions.includes(currentLandingPage)) {
            form.setValue("landing_page", "");
        }
    }, [selectedPermissions, currentLandingPage, form, roleData]);

    const edit = useMutation({
        mutationKey: ["edit-role"],
        mutationFn: async (data: z.infer<typeof roleSchema>) => {
            if (!id) return;
            const { permissions, menu_ids, landing_page } = data;

            const attach_permission = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/roles/${id}`, {
                method: "POST",
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    role_id: id,
                    permission_ids: permissions,
                    menu_ids,
                    landing_page: landing_page || null,
                })
            });

            if (!attach_permission.ok) {
                const error = await attach_permission.json();
                throw error;
            }

            return attach_permission.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['manage-roles'] });
            toast.success("Role berhasil diperbarui");
            router.push("/admin/manage-roles");
        },
        onError: (error: unknown) => {
            console.error(error);

            if (isAPIInsertError(error)) {
                Object.keys(error.errors).forEach((key) => {
                    form.setError(key as keyof z.infer<typeof roleSchema>, {
                        type: "server",
                        message: error.errors![key][0],
                    });
                });
            }

            if (error instanceof Error) {
                toast.error(error.message ?? "Gagal memperbarui role");
            }
        }
    });

    function onSubmit(data: z.infer<typeof roleSchema>) {
        edit.mutate(data);
    }

    if (isLoadingRole) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 w-1/2">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold tracking-tight">Ubah Role</h1>
                <Button variant="outline" onClick={() => router.back()}>
                    Kembali
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Form Ubah Role</CardTitle>
                    <CardDescription>
                        Ubah permissions untuk role ini.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form id="form-edit-role" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid gap-3">
                            <Controller
                                name="name"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="edit-role-name">
                                            Nama
                                        </FieldLabel>
                                        <Input
                                            {...field}
                                            id="edit-role-name"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Nama untuk role"
                                            disabled
                                        />
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid gap-3">
                            <Controller
                                name="display_name"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="edit-role-display-name">
                                            Nama display
                                        </FieldLabel>
                                        <Input
                                            {...field}
                                            id="edit-role-display-name"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Nama display untuk role"
                                            disabled
                                        />
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid gap-3">
                            <Controller
                                name="description"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="edit-role-description">
                                            Deskripsi
                                        </FieldLabel>
                                        <InputGroup>
                                            <InputGroupTextarea
                                                {...field}
                                                id="edit-role-description"
                                                placeholder="Deskripsi untuk role"
                                                rows={2}
                                                className="min-h-24 resize-none"
                                                aria-invalid={fieldState.invalid}
                                                disabled
                                            />
                                            <InputGroupAddon align="block-end">
                                                <InputGroupText className="tabular-nums">
                                                    {field.value?.length ?? 0}/50 characters
                                                </InputGroupText>
                                            </InputGroupAddon>
                                        </InputGroup>
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>
                        <div className="grid gap-3">
                            <Controller
                                name="permissions"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel htmlFor="role-permissions">
                                            Permissions
                                        </FieldLabel>
                                        <PermissionSelector
                                            value={field.value}
                                            onChange={field.onChange}
                                            options={list_permissions ?? []}
                                            loading={isLoadingPermissions}
                                        />
                                        {fieldState.invalid && (
                                            <FieldError errors={[fieldState.error]} />
                                        )}
                                    </Field>
                                )}
                            />
                        </div>

                        <div className="grid gap-3">
                            <Controller
                                name="landing_page"
                                control={form.control}
                                render={({ field, fieldState }) => {
                                    const availablePermissions = list_permissions?.filter(p => selectedPermissions.includes(p.value)) || [];
                                    const isDisabled = isLoadingPermissions || availablePermissions.length === 0;

                                    return (
                                        <Field data-invalid={fieldState.invalid}>
                                            <FieldLabel htmlFor="role-landing-page">Landing Page</FieldLabel>
                                            <Select
                                                key={field.value || "empty-landing"}
                                                value={field.value || ""}
                                                disabled={isDisabled}
                                                onValueChange={field.onChange}
                                            >
                                                <SelectTrigger id="role-landing-page">
                                                    <SelectValue
                                                        placeholder={
                                                            availablePermissions.length === 0
                                                                ? "Select permissions first"
                                                                : "Select landing page"
                                                        }
                                                    />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {availablePermissions.map((perm) => (
                                                        <SelectItem key={perm.value} value={perm.value}>
                                                            {perm.label} {perm.path ? `(${perm.path})` : ""}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                        </Field>
                                    );
                                }}
                            />
                        </div>

                        <div className="grid gap-3">
                            <Controller
                                control={form.control}
                                name="menu_ids"
                                render={({ field }) => (
                                    <Field className="flex flex-col gap-2">
                                        <FieldLabel htmlFor="role-menus">Menus</FieldLabel>
                                        <MenuSelector
                                            value={field.value}
                                            onChange={field.onChange}
                                            menus={list_menus ?? []}
                                            loading={isLoadingMenus}
                                        />
                                        <div className="text-xs text-muted-foreground">
                                            Pilih menu yang dapat diakses oleh role ini.
                                        </div>
                                    </Field>
                                )}
                            />
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button variant="outline" type="button" disabled={edit.isPending} onClick={() => router.back()}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={edit.isPending}>
                                {edit.isPending && <Loader2 className="animate-spin mr-2" />}
                                Simpan Perubahan
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}