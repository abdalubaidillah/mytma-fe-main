import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    const baseUrl = (process.env.API_URL || "http://tema-backend:8000").replace(/\/+$/, "");
    const response = await fetch(`${baseUrl}/api/pengembalian`, { cache: "no-store" });
    return new NextResponse(await response.arrayBuffer(), {
        status: response.status,
        headers: { "Content-Type": "application/json" },
    });
}
