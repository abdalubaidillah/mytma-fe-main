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
import { Spinner } from "./ui/spinner";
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
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useMFA from "@/hooks/zustand/use-mfa";
import { LoginResponse } from "@/app/auth/login/page";
import useProfile from "@/hooks/zustand/use-profile";
import Countdown from "./countdown";
import { extractTime } from "@/lib/utils";
import useRoles from "@/hooks/zustand/use-roles";
import { toast } from "sonner";

const MFASchema = z.object({
  code: z.string(),
  challenge_token: z.string()
});

export function OTPForm({ ...props }: React.ComponentProps<typeof Card>) {
  const router = useRouter();

  const { challenge_token, challenge_token_expired_in } = useMFA();
  const { setProfile } = useProfile();
  const { setRoles } = useRoles();

  const time_expired_challenge_token = extractTime(new Date(challenge_token_expired_in));

  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (
      challenge_token_expired_in &&
      Date.now() >= new Date(challenge_token_expired_in).getTime()
    ) {
      useMFA.persist.clearStorage();
      router.replace("/auth/login");
    }
  }, [router, challenge_token_expired_in]);

  const form = useForm<z.infer<typeof MFASchema>>({
    resolver: zodResolver(MFASchema),
    defaultValues: {
      code: "",
      challenge_token
    },
  });

  const code_value = form.watch("code");

  async function onSubmit(data: z.infer<typeof MFASchema>) {
    try {
      toast.error("");
      setLoading(true);

      const verify = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/auth/verify-mfa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data)
      });

      if (verify.status === 401) {
        toast.error(
          "OTP tidak valid!"
        );
        setLoading(false);
        return;
      } else if (verify.status !== 200) {
        throw new Error(verify.statusText);
      }

      const { data: verify_res } = await verify.json() as LoginResponse;

      if ("access_token" in verify_res && verify_res.access_token) {
        useMFA.persist.clearStorage();
        setProfile(verify_res.profile);
        setRoles(verify_res.roles);

        let redirectPath = "/";

        const mainRoleId = verify_res.profile?.main_role;
        const activeRole = verify_res.roles?.find(role => role.id === mainRoleId) || verify_res.roles?.[0];

        if (activeRole && activeRole.landing_page) {
            const landingPermission = activeRole.permissions?.data?.find(
                (perm) => perm.id === activeRole.landing_page
            );

            if (landingPermission?.route?.data?.path) {
                redirectPath = landingPermission.route.data.path;
            }
        }
        // console.log(redirectPath);

        router.push(redirectPath);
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
        <CardTitle>Masukkan kode verifikasi</CardTitle>
        <CardDescription>
          Kode verifikasi tersedia di aplikasi MFA anda
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          {
            time_expired_challenge_token ? (
              <Countdown
                hours={time_expired_challenge_token.hours}
                minutes={time_expired_challenge_token.minutes}
                seconds={time_expired_challenge_token.seconds}
                onFinish={() => router.replace("/auth/login")}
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

            <Button className="w-full" type="submit" disabled={loading || code_value.length < 6}>
              {loading && <Spinner />}
              Verifikasi
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
