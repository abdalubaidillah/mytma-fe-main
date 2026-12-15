import { NextRequest, NextResponse } from "next/server";

const baseUrl = () => (process.env.API_URL || "http://tema-backend:8000").replace(/\/+$/, "");

async function proxy(request: NextRequest, id: string, method: string) {
    const response = await fetch(`${baseUrl()}/api/peminjaman/${encodeURIComponent(id)}`, {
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

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params;
    return proxy(request, id, "PATCH");
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params;
    return proxy(request, id, "DELETE");
}
