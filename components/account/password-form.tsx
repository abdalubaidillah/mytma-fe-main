"use client";

import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogCancel,
    AlertDialogAction,
} from "@/components/ui/alert-dialog";

import { Loader2, Check, X } from "lucide-react";
import { passwordChecks, strongPassword } from "@/lib/utils";
import useProfile from "@/hooks/zustand/use-profile";

const schema = z
    .object({
        current_password: z.string().min(1, "Current password cannot be empty"),
        new_password: z.string().min(1, "New password cannot be empty"),
        new_password_confirmation: z.string().min(1, "Confirmation password cannot be empty"),
    })
    .refine((d) => d.new_password === d.new_password_confirmation, {
        message: "Passwords do not match",
        path: ["new_password_confirmation"],
    })
    .refine((d) => strongPassword(d.new_password), {
        message: "Weak password",
        path: ["new_password"],
    });


export function PasswordForm() {
    const { isLoading, hasHydrated } = useProfile();
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isLocked, setIsLocked] = useState(false);


    const loading = isLoading || !hasHydrated;

    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            current_password: "",
            new_password: "",
            new_password_confirmation: "",
        },
    });

    const mutation = useMutation({
        mutationFn: async (payload: any) => {
            const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/account/change-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (!res.ok) throw await res.json();
        },
        onSuccess: () => {
            setIsLocked(false);
            toast.success("Password updated");
        },
        onError: (e: any) => {
            setIsLocked(false);
            toast.error(e?.message)
        },
    });

    const onSave = async () => {
        try {
            setIsLocked(true);
            await mutation.mutateAsync(form.getValues());
            form.reset();
        } finally {
            setIsLocked(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />

                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />

                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />

                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />

                <Skeleton className="h-10 w-full" />
            </div>
        );
    }


    return (
        <div className="space-y-4">
            <Controller
                name="current_password"
                control={form.control}
                render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Current Password</FieldLabel>
                        <Input type="password" {...field} />
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                )}
            />

            <Controller
                name="new_password"
                control={form.control}
                render={({ field, fieldState }) => {
                    const password = field.value ?? "";
                    const showChecks = password.length > 0;
                    const checks = passwordChecks(password);

                    const CheckItem = ({
                        ok,
                        label,
                    }: {
                        ok: boolean;
                        label: string;
                    }) => (
                        <div
                            className={`text-xs flex items-center gap-2 ${ok ? "text-green-600" : "text-muted-foreground"
                                }`}
                        >
                            {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                            <span>{label}</span>
                        </div>
                    );

                    return (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>New Password</FieldLabel>

                            <Input
                                {...field}
                                onChange={(e) => {
                                    field.onChange(e.target.value.replace(/\s+/g, ""));
                                }}
                                disabled={isLocked}
                            />


                            <div
                                className={`
                                    overflow-hidden transition-all duration-300 ease-out
                                    ${showChecks ? "max-h-40 opacity-100 mt-2" : "max-h-0 opacity-0"}
                                `}
                            >
                                <div className="space-y-1">
                                    <CheckItem ok={checks.length} label="At least 8 characters" />
                                    <CheckItem ok={checks.uppercase} label="Uppercase letter" />
                                    <CheckItem ok={checks.lowercase} label="Lowercase letter" />
                                    <CheckItem ok={checks.number} label="Number" />
                                    <CheckItem ok={checks.symbol} label="Symbol" />
                                </div>
                            </div>

                            {fieldState.error && <FieldError errors={[fieldState.error]} />}
                        </Field>
                    );
                }}
            />

            <Controller
                name="new_password_confirmation"
                control={form.control}
                render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Confirm Password</FieldLabel>
                        <Input type="password" {...field} />
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                )}
            />

            <Button
                className="w-full mt-4"
                disabled={isLocked}
                type="button"
                onClick={async () => {
                    const valid = await form.trigger();
                    if (valid) setConfirmOpen(true);
                }}
            >
                {isLocked && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLocked ? "Updating..." : "Update Password"}
            </Button>

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Update User?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to update your password? This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                setConfirmOpen(false);
                                onSave();
                            }}
                        >
                            Update
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
