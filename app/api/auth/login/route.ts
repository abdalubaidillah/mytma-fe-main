import { Profile } from "@/hooks/zustand/use-profile";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export interface TokenResponse {
    message?: {
        access_token: string;
        user: {
            email: string;
            fullname: string;
        }
    };
    access_token?: string;
    expires_in?: number;
    home_page?: string;
    full_name?: number;
}

export async function clearToken() {
    const cookieStore = await cookies();

    if (cookieStore.has("access_token")) {
        cookieStore.delete("access_token");
    }
    if (cookieStore.has("expired_at")) {
        cookieStore.delete("expired_at");
    }
}

export async function POST(req: NextRequest) {
    const cookieStore = await cookies();

    try {
        const { username, password } = await req.json();

        const login = await fetch(process.env.API_URL + "/api/method/mytma.api.auth.login", {
            method: "POST",
            headers: {
                accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: username,
                password,
            }),
        });

        if (login.status === 401 || login.status === 417) {
            clearToken();

            return NextResponse.json(
                {
                    transaction: false,
                    message: "Email atau password yang anda masukkan salah! Mohon periksa kembali data anda!",
                    data: null,
                },
                { status: 401 }
            );
        } else if (login.status !== 200) {
            clearToken();

            throw new Error(login.statusText);
        }

        const login_res = (await login.json()) as TokenResponse;
        const access_token = login_res.message?.access_token || login_res.access_token;

        if (access_token) {
            cookieStore.set({
                name: "access_token",
                value: access_token,
                httpOnly: true,
                sameSite: "lax",
            });

            const expired_at = Date.now() + 60 * 60 * 1000;
            cookieStore.set({
                name: "expired_at",
                value: String(expired_at),
                httpOnly: true,
                sameSite: "lax",
            });

            const get_profile = await fetch(process.env.API_URL + "/api/method/mytma.api.employee.profile", {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json",
                    authorization: "Token " + access_token,
                },
            });

            if (!get_profile.ok) {
                clearToken();

                return NextResponse.json(
                    {
                        transaction: false,
                        message: "Gagal mengambil profile!",
                        data: null,
                    },
                    { status: 401 }
                );
            }

            const { data: profile }: { data: Profile; } = await get_profile.json();

            return NextResponse.json(
                {
                    transaction: false,
                    message: "Success",
                    data: {
                        access_token: true,
                        profile,
                        roles: []
                    },
                },
                { status: 200 }
            );
        }

        return NextResponse.json(
            {
                transaction: false,
                message: "Success",
                data: login_res,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error(error);

        clearToken();

        if (error instanceof Error) {
            return NextResponse.json(
                {
                    transaction: false,
                    message: process.env.NODE_ENV === "development" ? error.message : "Failed",
                    data: null,
                },
                { status: 500 }
            );
        } else {
            return NextResponse.json(
                {
                    transaction: false,
                    message: process.env.NODE_ENV === "development" ? error : "Failed",
                    data: null,
                },
                { status: 500 }
            );
        }
    }
}