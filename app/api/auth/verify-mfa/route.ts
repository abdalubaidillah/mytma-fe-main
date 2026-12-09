import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { TokenResponse, clearToken } from "../login/route";
import { Profile } from "@/hooks/zustand/use-profile";
import { Role } from "@/hooks/zustand/use-roles";

export async function POST(req: NextRequest) {
    const cookieStore = await cookies();

    try {
        const { code, challenge_token } = await req.json();
        const params = {
            code,
            challenge_token,
            client_type: "web",
            client_id: process.env.API_CLIENT_ID,
            client_secret: process.env.API_CLIENT_SECRET
        }
        // console.log(params)

        const verify = await fetch(process.env.API_URL + "/v1/mfa/verify", {
            method: "POST",
            headers: {
                accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify(params),
        });

        if (verify.status === 401) {
            clearToken();

            return NextResponse.json(
                {
                    transaction: false,
                    message: "OTP tidak valid!",
                    data: null,
                },
                { status: 401 }
            );
        } else if (verify.status !== 200) {
            clearToken();
            throw new Error(verify.statusText);
        }

        const verify_res = (await verify.json()) as TokenResponse;
        const access_token = verify_res.access_token || verify_res.message?.access_token;

        if (access_token) {
            cookieStore.set({
                name: "access_token",
                value: access_token,
                httpOnly: true,
                sameSite: "lax",
            });

            const expires_in = verify_res.expires_in ?? 60;
            const expired_at = Date.now() + expires_in * 60 * 1000;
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
                    authorization: "Bearer " + access_token,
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

            const { data: profile }: { data: any; } = await get_profile.json();
            const userId = profile?.id || profile?.user || profile?.employee?.name || "";

            const get_role = await fetch(process.env.API_URL + `/v1/users/${userId}/roles?include=permissions.route,menus.route`, {
                method: "GET",
                headers: {
                    accept: "application/json",
                    "Content-Type": "application/json",
                    authorization: "Bearer " + access_token,
                },
            });

            if (!get_role.ok) {
                clearToken();

                return NextResponse.json(
                    {
                        transaction: false,
                        message: "Gagal mengambil role!",
                        data: null,
                    },
                    { status: 401 }
                );
            }

            const { data: roles }: { data: Role[]; } = await get_role.json();

            return NextResponse.json(
                {
                    transaction: false,
                    message: "Success",
                    data: {
                        access_token: true,
                        profile,
                        roles,
                    },
                },
                { status: 200 }
            );
        } else {
            clearToken();

            return NextResponse.json(
                {
                    transaction: false,
                    message: "OTP tidak valid!",
                    data: null,
                },
                { status: 401 }
            );
        }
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
