"use client";

import { LoginForm } from "@/components/auth/login/login-form";
import { VerifyOTPForm } from "@/components/auth/login/verify-otp-form";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import useMFA from "@/hooks/zustand/use-mfa";
import useProfile, { Profile } from "@/hooks/zustand/use-profile";
import useRoles, { Role } from "@/hooks/zustand/use-roles";
import { ChangePasswordForm } from "@/components/auth/login/change-password";
import { toast, Toaster } from "sonner";

export type LoginMFAResponse = {
  mfa_required: boolean;
  setup: boolean | {
    otpauth_uri: string;
  };
  challenge_token: string;
  challenge_token_expired_in: string;
};

export type LoginMustChangePasswordResponse = {
  must_change_password: boolean;
  challenge_token: string;
  challenge_token_expired_in: string;
};

type LoginSuccessResponse = {
  access_token: boolean;
  profile: Profile;
  roles: Role[];
};

export type LoginResponse = {
  transaction: boolean;
  message: string;
  data: LoginMFAResponse | LoginMustChangePasswordResponse | LoginSuccessResponse;
};

const inputSchema = z.object({
  email: z.string().trim().min(1, "Email/Username harus diisi!"),
  password: z.string().min(1),
});

export type LoginSchema = z.infer<typeof inputSchema>;

export default function Page() {
  const router = useRouter();

  const setChallengeToken = useMFA(state => state.setChallengeToken);
  const { setProfile } = useProfile();
  const { setRoles } = useRoles();

  const [page, setPage] = useState<"login" | "verify-mfa" | "change-password">("login");
  const [loading, setLoading] = useState<boolean>(false);

  const [code, setCode] = useState<{ qr: string, challenge_token: string, challenge_token_expired_in: string; }>({
    qr: "",
    challenge_token: "",
    challenge_token_expired_in: ""
  });

  const form = useForm<LoginSchema>({
    resolver: zodResolver(inputSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function submit(values: LoginSchema) {
    try {
      setLoading(true);

      const login = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: values.email,
          password: values.password,
        }),
      });

      if (login.status === 401) {
        toast.error(
          "Email atau password yang anda masukkan salah! Mohon periksa kembali data anda!"
        );
        setLoading(false);
        return;
      } else if (login.status !== 200) {
        throw new Error(login.statusText);
      }

      const { data: login_res } = await login.json() as LoginResponse;

      if ("access_token" in login_res) {
        if (login_res.access_token === true) {
          setProfile(login_res.profile);
          setRoles(login_res.roles);

          const redirectPath = "/";

          router.push(redirectPath);
        } else {
          toast.error(
            "Email atau password yang anda masukkan salah! Mohon periksa kembali data anda!"
          );
          setLoading(false);
          return;
        }
      } else if ("must_change_password" in login_res) {
        if (login_res.must_change_password === true) {
          setCode({
            qr: "",
            challenge_token: login_res.challenge_token,
            challenge_token_expired_in: login_res.challenge_token_expired_in,
          });

          setPage("change-password");
        }
      } else {
        if (login_res.setup === false) {
          setChallengeToken({
            challenge_token: login_res.challenge_token,
            challenge_token_expired_in: login_res.challenge_token_expired_in,
          });

          router.push("/auth/otp");
        } else if (typeof login_res.setup === "object" && login_res.setup.otpauth_uri) {
          setCode({
            qr: login_res.setup.otpauth_uri,
            challenge_token: login_res.challenge_token,
            challenge_token_expired_in: login_res.challenge_token_expired_in
          });

          setPage("verify-mfa");
        }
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
          "Terjadi kesalahan ketika melakukan login. Silakan hubungi admin!",
        );
      }
    }
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      {page === "verify-mfa" ? (
        <div className="w-full max-w-md">
          <VerifyOTPForm
            qr={code.qr}
            challenge_token={code.challenge_token}
            challenge_token_expired_in={code.challenge_token_expired_in}
            setCode={setCode}
            setPage={setPage}
          />
        </div>
      ) : (
        page === "change-password" ? (
          <ChangePasswordForm
            challenge_token={code.challenge_token}
            challenge_token_expired_in={code.challenge_token_expired_in}
          />
        ) : (
          <div className="w-full max-w-sm">
            <LoginForm
              form={form}
              submit={submit}
              loading={loading}
            />
          </div>
        )
      )}

      <Toaster richColors closeButton />
    </div>
  );
}
