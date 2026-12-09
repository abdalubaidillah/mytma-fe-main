"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Spinner } from "@/components/ui/spinner";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { InputPassword } from "@/components/ui/input-password";
import { Check, X } from "lucide-react";

import ThemedLogo from "@/components/themed-logo";
import { useState } from "react";
import { toast } from "sonner";

const changePasswordSchema = z.object({
    current_password: z.string().min(1, {
        message: "Password saat ini wajib diisi",
    }),
    new_password: z.string()
        .min(8, { message: "Password minimal harus terdiri dari 8 karakter" })
        .regex(/[A-Z]/, { message: "Password harus mengandung minimal 1 huruf besar" })
        .regex(/[a-z]/, { message: "Password harus mengandung minimal 1 huruf kecil" })
        .regex(/[0-9]/, { message: "Password harus mengandung minimal 1 angka" })
        .regex(/[^A-Za-z0-9]/, { message: "Password harus mengandung minimal 1 karakter spesial" }),
    new_password_confirmation: z.string().min(1, {
        message: "Konfirmasi password wajib diisi",
    }),
}).superRefine((data, ctx) => {
    if (data.new_password === data.current_password) {
        ctx.addIssue({
            code: "custom",
            message: "Password baru tidak boleh sama dengan password saat ini",
            path: ["new_password"],
        });
    }

    if (data.new_password_confirmation !== data.new_password) {
        ctx.addIssue({
            code: "custom",
            message: "Konfirmasi password tidak cocok dengan password baru",
            path: ["new_password_confirmation"],
        });
    }
});

type ChangePasswordSchema = z.infer<typeof changePasswordSchema>;


export function ChangePasswordForm({
    challenge_token,
    challenge_token_expired_in,
}: {
    challenge_token: string;
    challenge_token_expired_in: string;
}) {
    const [loading, setLoading] = useState<boolean>(false);

    const form = useForm<ChangePasswordSchema>({
        resolver: zodResolver(changePasswordSchema),
        mode: "all",
        defaultValues: {
            current_password: "",
            new_password: "",
            new_password_confirmation: "",
        },
    });

    const newPassword = useWatch({
        control: form.control,
        name: "new_password",
    }) || "";

    const passwordRequirements = [
        { id: "length", regex: /.{8,}/, text: "Minimal 8 karakter" },
        { id: "uppercase", regex: /[A-Z]/, text: "Minimal 1 huruf besar" },
        { id: "lowercase", regex: /[a-z]/, text: "Minimal 1 huruf kecil" },
        { id: "number", regex: /[0-9]/, text: "Minimal 1 angka" },
        { id: "special", regex: /[^A-Za-z0-9]/, text: "Minimal 1 karakter spesial" },
    ];

    const strengthScore = passwordRequirements.filter((req) => req.regex.test(newPassword)).length;

    const getStrengthColor = (score: number) => {
        if (score === 0) return "bg-border";
        if (score <= 2) return "bg-red-500";
        if (score <= 4) return "bg-yellow-500";
        return "bg-green-500";
    };

    const getStrengthText = (score: number) => {
        if (score === 0) return "Belum ada";
        if (score <= 2) return "Lemah (Weak)";
        if (score <= 4) return "Sedang (Fair)";
        return "Kuat (Strong)";
    };

    async function onSubmit(data: z.infer<typeof changePasswordSchema>) {
        try {
            setLoading(true);

            const change_pass = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/v1/change-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    challenge_token,
                    challenge_token_expired_in,
                    ...data
                })
            });

            if (!change_pass.ok) {
                if (change_pass.status === 401) {
                    const { message } = await change_pass.json();
                    if (message === "Change-Password expired") {
                        toast.error("Token change password sudah expired, silakan login kembali");
                        window.location.reload();

                        return;
                    } else {
                        toast.error("Password saat ini salah");
                    }

                    return;
                }

                throw new Error("Gagal melakukan perubahan password");
            }

            if (change_pass.status === 200) {
                toast.success("Password berhasil diubah, silakan login kembali");

                setTimeout(() => {
                    window.location.reload();
                }, 2000);
            }
        } catch (error: unknown) {
            console.error(error);

            if (error instanceof Error && process.env.NODE_ENV === "development") {
                toast.error(
                    error.message
                );
            } else {
                toast.error(
                    "Gagal melakukan perubahan password",
                );
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className={cn("w-full max-w-sm flex flex-col gap-6")}>
            <Card>
                <CardHeader>
                    <CardTitle className="flex justify-center items-center gap-2">
                        <ThemedLogo width={256} height={128} />
                    </CardTitle>
                    <CardDescription className="text-center">
                        Silakan ganti password anda
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="current_password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Password Saat Ini</FormLabel>
                                        <FormControl>
                                            <InputPassword required {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="new_password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Password Baru</FormLabel>
                                        <FormControl>
                                            <InputPassword required {...field} />
                                        </FormControl>

                                        <div className="flex flex-col gap-2 pt-2">
                                            <div className="flex items-center justify-between text-xs">
                                                <span>Kekuatan Password:</span>
                                                <span className="font-medium">{getStrengthText(strengthScore)}</span>
                                            </div>
                                            <div className="flex gap-1 h-1.5 w-full">
                                                {[1, 2, 3, 4, 5].map((index) => (
                                                    <div
                                                        key={index}
                                                        className={cn(
                                                            "h-full flex-1 rounded-full transition-all",
                                                            index <= strengthScore ? getStrengthColor(strengthScore) : "bg-border"
                                                        )}
                                                    />
                                                ))}
                                            </div>
                                            <div className="flex flex-col gap-1.5 mt-2 text-xs text-muted-foreground">
                                                {passwordRequirements.map((req) => {
                                                    const isMet = req.regex.test(newPassword);
                                                    return (
                                                        <div key={req.id} className="flex items-center gap-2">
                                                            {isMet ? (
                                                                <Check className="h-3 w-3 text-green-500" />
                                                            ) : (
                                                                <X className="h-3 w-3 text-red-500" />
                                                            )}
                                                            <span className={isMet ? "text-green-600 dark:text-green-500" : ""}>
                                                                {req.text}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="new_password_confirmation"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Konfirmasi Password</FormLabel>
                                        <FormControl>
                                            <InputPassword required {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <Button className="w-full" type="submit" disabled={loading}>
                                {loading && <Spinner />}
                                Submit
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
