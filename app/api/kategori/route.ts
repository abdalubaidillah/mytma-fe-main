import { NextRequest, NextResponse } from "next/server";

const baseUrl = () => (process.env.API_URL || "http://tema-backend:8000").replace(/\/+$/, "");

async function proxy(request: NextRequest, path = "", method = request.method) {
    const url = new URL(`${baseUrl()}/api/kategori${path}${request.nextUrl.search}`);
    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: method === "GET" || method === "DELETE" ? undefined : await request.text(),
        cache: "no-store",
    });
    return new NextResponse(response.status === 204 ? null : await response.arrayBuffer(), {
        status: response.status,
        headers: { "Content-Type": response.headers.get("Content-Type") || "application/json" },
    });
}

export async function GET(request: NextRequest) {
    return proxy(request);
}

export async function POST(request: NextRequest) {
    return proxy(request, "", "POST");
}
