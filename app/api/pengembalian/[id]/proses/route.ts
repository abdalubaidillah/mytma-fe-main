import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params;
    const baseUrl = (process.env.API_URL || "http://tema-backend:8000").replace(/\/+$/, "");
    const response = await fetch(`${baseUrl}/api/pengembalian/${encodeURIComponent(id)}/proses`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: "{}",
        cache: "no-store",
    });
    return new NextResponse(await response.arrayBuffer(), {
        status: response.status,
        headers: { "Content-Type": response.headers.get("Content-Type") || "application/json" },
    });
}
