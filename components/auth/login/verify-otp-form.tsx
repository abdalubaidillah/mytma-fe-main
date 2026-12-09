"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import QRCode from "react-qr-code";
import { Spinner } from "@/components/ui/spinner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoginResponse } from "@/app/auth/login/page";
import { extractTime } from "@/lib/utils";
import Countdown from "@/components/countdown";
import useProfile from "@/hooks/zustand/use-profile";
import useRoles from "@/hooks/zustand/use-roles";
import { toast } from "sonner";

const MFASchema = z.object({
  code: z.string().min(6, {
    message: "Kode yang dimasukkan harus terdiri dari 6 digit",
  }),
  challenge_token: z.string(),
});

export function VerifyOTPForm({
  qr,
  challenge_token,
  challenge_token_expired_in,
  setCode,
  setPage,
  ...props
}: {
  qr: string;
  challenge_token: string;
  challenge_token_expired_in: string;
  setCode: Dispatch<SetStateAction<{ qr: string, challenge_token: string, challenge_token_expired_in: string; }>>;
  setPage: Dispatch<SetStateAction<"login" | "verify-mfa" | "change-password">>;
} & React.ComponentProps<typeof Card>) {
  const router = useRouter();
  const { setProfile } = useProfile();
  const { setRoles } = useRoles();

  const time_expired_challenge_token = extractTime(new Date(challenge_token_expired_in));

  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!challenge_token_expired_in) {
      router.replace("/auth/login");
    }
  }, [router, challenge_token_expired_in]);

  const form = useForm<z.infer<typeof MFASchema>>({
    resolver: zodResolver(MFASchema),
    defaultValues: {
      code: "",
      challenge_token,
    },
  });

  const code_value = form.watch("code");

  async function onSubmit(data: z.infer<typeof MFASchema>) {
    try {
      setLoading(true);

      const verify = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/auth/verify-mfa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data)
      });

      if (!verify.ok) {
        throw new Error("Gagal melakukan verifikasi MFA");
      }

      const { data: verify_res } = await verify.json() as LoginResponse;

      if ("access_token" in verify_res && verify_res.access_token) {
        setProfile(verify_res.profile);
        setRoles(verify_res.roles);

        router.push("/");
      }
    } catch (error: unknown) {
      console.error(error);

      setLoading(false);

      if (error instanceof Error && process.env.NODE_ENV === "development") {
        toast.error(
          error.message
        );
      } else {
        toast.error(
          "Gagal melakukan verifikasi MFA",
        );
      }
    }
  }

  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle>Aktifkan Multi Factor Authentication (MFA)</CardTitle>
        <CardDescription>
          Silakan scan QR Code di bawah ini untuk mengaktifkan MFA anda terlebih
          dahulu
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-center items-center mb-6">
          {qr ? (
            <QRCode value={qr ?? ""} />
          ) : (
            <Spinner className="size-20" />
          )}
        </div>

        <div className="mb-4">
          {
            challenge_token_expired_in ? (
              <Countdown
                hours={time_expired_challenge_token.hours}
                minutes={time_expired_challenge_token.minutes}
                seconds={time_expired_challenge_token.seconds}
                onFinish={() => {
                  setCode({ qr: "", challenge_token: "", challenge_token_expired_in: "" });
                  setPage("login");
                }}
              />
            ) : null
          }
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kode Verifikasi</FormLabel>
                  <FormControl>
                    <div className="w-full flex justify-center">
                      <InputOTP
                        {...field}
                        maxLength={6}
                        pattern={REGEXP_ONLY_DIGITS}
                        required
                        autoFocus
                        onComplete={form.handleSubmit(onSubmit)}
                      >
                        <InputOTPGroup className="gap-2.5 *:data-[slot=input-otp-slot]:rounded-md *:data-[slot=input-otp-slot]:border">
                          <InputOTPSlot index={0} />
                          <InputOTPSlot index={1} />
                          <InputOTPSlot index={2} />
                          <InputOTPSlot index={3} />
                          <InputOTPSlot index={4} />
                          <InputOTPSlot index={5} />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </FormControl>
                  <FormDescription>
                    Masukkan 6 digit kode yang ada pada aplikasi MFA anda untuk
                    menyelesaikan proses verifikasi
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button className="w-full" type="submit" disabled={loading && code_value.length < 6}>
              {loading && <Spinner />}
              Verifikasi
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
