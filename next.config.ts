import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    allowedDevOrigins: [
        "172.25.240.1",
        "172.*.*.*",
        "192.168.*.*",
        "10.*.*.*",
        "localhost",
        "127.0.0.1",
    ],
    basePath: process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "",
    trailingSlash: false,
    async redirects() {
        if (!process.env.NEXT_PUBLIC_BASE_PATH) return [];
        return [
            {
                source: '/',
                destination: `/${process.env.NEXT_PUBLIC_BASE_PATH}`,
                basePath: false,
                permanent: false,
            },
        ];
    },
};

export default nextConfig;
