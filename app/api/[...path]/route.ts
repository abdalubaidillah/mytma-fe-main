import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

async function proxy(req: NextRequest, path: string[]) {
    const cookieStore = await cookies();
    const token = cookieStore.get("access_token")?.value;

    const baseUrl = (process.env.API_URL || "").replace(/\/+$/, "");
    const customAssetRoutes = ["kategori", "assets", "peminjaman", "pengembalian"];
    const upstreamPath = customAssetRoutes.includes(path[0])
        ? `api/${path.join("/")}`
        : path.join("/");
    const targetUrl = new URL(`${baseUrl}/${upstreamPath}`);

    req.nextUrl.searchParams.forEach((value, key) => {
        targetUrl.searchParams.append(key, value);
    });

    const headers = new Headers(req.headers);

    headers.delete("host");
    headers.delete("content-length");
    headers.set("Accept", "application/json");

    if (token) {
        const authHeader = token.startsWith("Token ") || token.startsWith("Bearer ") ? token : (token.includes(":") ? `Token ${token}` : `Bearer ${token}`);
        headers.set("Authorization", authHeader);
    }

    const res = await fetch(targetUrl.toString(), {
        method: req.method,
        headers,
        body: req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer(),
    });

    if (targetUrl.pathname.includes("Employee%20Group") || targetUrl.pathname.includes("Employee Group") || targetUrl.searchParams.get("doctype") === "Employee Group") {
        console.log(`[PROXY DEBUG] ${req.method} ${targetUrl.toString()} -> Status ${res.status}`);
    }

    const responseHeaders = new Headers(res.headers);

    return new NextResponse(res.body, {
        status: res.status,
        headers: responseHeaders,
    });
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const { path } = await context.params;
    return proxy(req, path);
}

export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const { path } = await context.params;
    return proxy(req, path);
}

export async function PUT(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const { path } = await context.params;
    return proxy(req, path);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const { path } = await context.params;
    return proxy(req, path);
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const { path } = await context.params;
    return proxy(req, path);
}
