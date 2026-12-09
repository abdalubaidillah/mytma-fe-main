"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import { permissionSchema } from "@/app/(protected)/admin/manage-permissions/page";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText, InputGroupTextarea } from "@/components/ui/input-group";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { isAPIInsertError } from "@/types/api-insert-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { HTTP_METHODS } from "@/app/(protected)/admin/manage-permissions/page";

export default function AddPermissionModal({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: () => void;
}) {
    const queryClient = useQueryClient();

    const form = useForm<z.infer<typeof permissionSchema>>({
        resolver: zodResolver(permissionSchema),
        defaultValues: {
            name: "",
            display_name: "",
            description: "",
            guard_name: "web",
            route: {
                method: "GET",
                path: "",
                is_active: false,
                is_public: false,
            }
        },
    });

    useEffect(() => {
        if (!open) {
            form.reset();
        }
    }, [open, form]);

    const add = useMutation({
        mutationKey: ["add-permission"],
        mutationFn: async (data: z.infer<typeof permissionSchema>) => {
            const insert = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/v1/permissions", {
                method: "POST",
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data)
            });

            if (!insert.ok) {
                const error = await insert.json();
                throw error;
            }

            return insert.json();
        },
        onSuccess: () => {
            onOpenChange();
            queryClient.invalidateQueries({ queryKey: ['manage-permissions'] });
            toast.success("Permission baru berhasil ditambahkan");
        },
        onError: (error: unknown) => {
            console.error(error);

            if (isAPIInsertError(error)) {
                Object.keys(error.errors).forEach((key) => {
                    form.setError(key as keyof z.infer<typeof permissionSchema>, {
                        type: "server",
                        message: error.errors[key][0],
                    });
                });
            }

            if (error instanceof Error) {
                toast.error(error.message ?? "Gagal menambahkan permission baru");
            }
        }
    });

    function onSubmit(data: z.infer<typeof permissionSchema>) {
        add.mutate(data);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <form id="form-add-permission" onSubmit={form.handleSubmit(onSubmit)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tambah permission</DialogTitle>
                        <DialogDescription>
                            Form untuk penambahan permission dan route
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-4">
                        <Controller
                            name="name"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="permission-name">
                                        Nama
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="permission-name"
                                        autoFocus
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Nama"
                                    />
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />

                        <Controller
                            name="display_name"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="permission-display-name">
                                        Nama display
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="permission-display-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Nama display"
                                    />
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />

                        <Controller
                            name="description"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="permission-description">
                                        Deskripsi
                                    </FieldLabel>
                                    <InputGroup>
                                        <InputGroupTextarea
                                            {...field}
                                            id="permission-description"
                                            placeholder="Deskripsi"
                                            rows={2}
                                            className="min-h-24 resize-none"
                                            aria-invalid={fieldState.invalid}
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

                        <Controller
                            name="route.method"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="route-method">Method</FieldLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <SelectTrigger id="route-method" aria-invalid={fieldState.invalid}>
                                            <SelectValue placeholder="Select method" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {HTTP_METHODS.map((method) => (
                                                <SelectItem key={method} value={method}>
                                                    {method}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />

                        <Controller
                            name="route.path"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="route-path">Path</FieldLabel>
                                    <InputGroup>
                                        <InputGroupInput
                                            {...field}
                                            id="route-path"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Path route"
                                        />
                                        <InputGroupAddon>
                                            <InputGroupText>/</InputGroupText>
                                        </InputGroupAddon>
                                    </InputGroup>
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />

                        <Controller
                            name="route.is_active"
                            control={form.control}
                            render={({ field }) => (
                                <div className="flex items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FieldLabel htmlFor="is_active" className="text-base">
                                            Active
                                        </FieldLabel>
                                    </div>
                                    <Switch
                                        id="is_active"
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                        className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-red-500"
                                    />
                                </div>
                            )}
                        />

                        <Controller
                            name="route.is_public"
                            control={form.control}
                            render={({ field }) => (
                                <div className="flex items-center justify-between rounded-lg border p-4">
                                    <div className="space-y-0.5">
                                        <FieldLabel htmlFor="is_public" className="text-base">
                                            Public
                                        </FieldLabel>
                                    </div>
                                    <Switch
                                        id="is_public"
                                        checked={field.value}
                                        onCheckedChange={field.onChange}
                                    />
                                </div>
                            )}
                        />
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" type="button" disabled={add.isPending}>Batal</Button>
                        </DialogClose>
                        <Button type="submit" form="form-add-permission" disabled={add.isPending}>
                            {add.isPending && <Loader2 className="animate-spin" />}
                            Tambah
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </form>
        </Dialog >
    );
}
