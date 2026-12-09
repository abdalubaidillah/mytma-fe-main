import { NextResponse } from "next/server";
import { clearToken } from "../login/route";
import { cookies } from "next/headers";

export async function POST() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("access_token")?.value;

        const logout = await fetch(process.env.API_URL + "/api/method/mytma.api.auth.logout", {
            method: "POST",
            headers: {
                accept: "application/json",
                "Content-Type": "application/json",
                authorization: "Bearer " + token,
            },
        });

        if (!logout.ok) {
            clearToken();

            return NextResponse.json(
                {
                    transaction: false,
                    message: "Gagal melakukan logout!",
                    data: null,
                },
                { status: 401 }
            );
        }

        clearToken();

        return NextResponse.json(
            {
                transaction: false,
                message: "Success",
                data: null,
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
