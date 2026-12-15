import { NextRequest, NextResponse } from "next/server";

const baseUrl = () => (process.env.API_URL || "http://tema-backend:8000").replace(/\/+$/, "");

async function proxy(request: NextRequest, kode: string, method: string) {
    const response = await fetch(`${baseUrl()}/api/assets/${encodeURIComponent(kode)}`, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: method === "DELETE" ? undefined : await request.text(),
        cache: "no-store",
    });
    return new NextResponse(response.status === 204 ? null : await response.arrayBuffer(), {
        status: response.status,
        headers: { "Content-Type": response.headers.get("Content-Type") || "application/json" },
    });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ kode: string }> }) {
    const { kode } = await context.params;
    return proxy(request, kode, "PATCH");
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ kode: string }> }) {
    const { kode } = await context.params;
    return proxy(request, kode, "DELETE");
}
