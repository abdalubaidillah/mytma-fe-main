import { NextFetchEvent, NextRequest, NextResponse } from "next/server";

function isTokenValid(req: NextRequest) {
    const accessToken = req.cookies.get("access_token")?.value;
    const expiredAt = req.cookies.get("expired_at")?.value;

    if (!accessToken || !expiredAt) return false;

    const expiredTime = Number(expiredAt);
    if (Number.isNaN(expiredTime)) return false;

    return Date.now() <= expiredTime;
}

function redirectToLogin(request: NextRequest) {
    const loginUrl = request.nextUrl.clone();

    loginUrl.pathname = `/auth/login`;

    // hanya simpan path tanpa basePath
    const redirectPath = request.nextUrl.pathname.replace(request.nextUrl.basePath, "") || "/";

    loginUrl.searchParams.set("redirect", redirectPath);

    const response = NextResponse.redirect(loginUrl);

    if (response.cookies.has("access_token")) {
        response.cookies.delete("access_token");
    }
    if (response.cookies.has("expired_at")) {
        response.cookies.delete("expired_at");
    }

    return response;
}

export async function proxy(req: NextRequest, event: NextFetchEvent) {
    try {
        const pathname = req.nextUrl.pathname.replace(process.env.NEXT_PUBLIC_BASE_PATH!, "");

        if (pathname === "/favicon.ico" || pathname.startsWith("/_") || pathname.startsWith("/.")) {
            return NextResponse.next();
        }

        const unprotected_route = pathname.startsWith("/auth");
        const token_valid = isTokenValid(req);

        if (unprotected_route && token_valid) {
            return NextResponse.redirect(new URL("/", req.url));
        }

        if (!unprotected_route && !token_valid) {
            return redirectToLogin(req);
        }

        if (!unprotected_route && token_valid) {
            // const apiUrl = new URL('/api/v1/frontend-route-logs', req.url);

            // const logPromise = fetch(apiUrl, {
            //     method: 'POST',
            //     headers: {
            //         'Content-Type': 'application/json',
            //         accept: 'application/json',
            //         'Authorization': `Bearer ${req.cookies.get("access_token")?.value}`,
            //         'User-Agent': req.headers.get("user-agent") ?? "node"
            //     },
            //     body: JSON.stringify({
            //         path: req.nextUrl.pathname,
            //         route_name: null,
            //     }),
            // }).catch((error) => {
            //     console.error('Middleware logging failed:', error);
            // });

            // event.waitUntil(logPromise);
        }


        return NextResponse.next();
    } catch (error: unknown) {
        console.log(error);
    }
}

export const config = {
    matcher: [
        "/",
        "/((?!api|_next/static|_next/image|.*\\.png$).*)"
    ], // Specify the routes the middleware applies to
};
