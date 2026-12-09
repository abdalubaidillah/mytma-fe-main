"use client";

import useRoles from "@/hooks/zustand/use-roles";
import { usePathname, notFound } from "next/navigation";
import { useEffect, useMemo } from "react";

interface PermissionGuardProps {
    children: React.ReactNode;
}

export default function PermissionGuard({ children }: PermissionGuardProps) {
    const pathname = usePathname();
    const { roles, isLoading, hasHydrated } = useRoles();

    const isAllowed = useMemo(() => {
        if (pathname === "/" || pathname.startsWith("/auth/")) {
            return true;
        }

        if (!hasHydrated || isLoading) return false;

        const isAdmin = roles.some((role) => role.name === "admin" || role.name === "superadmin");
        if (isAdmin) return true;

        const allPermissions = roles.flatMap((role) => role.permissions.data);

        const allowedPaths = allPermissions
            .map((permission) => permission.route?.data?.path)
            .filter((path): path is string => !!path);

        return allowedPaths.includes(pathname);
    }, [pathname, roles, hasHydrated, isLoading]);

    useEffect(() => {
        if (!hasHydrated || isLoading) return;

        let title = process.env.NEXT_PUBLIC_APPLICATION_NAME!;

        const allPermissions = roles.flatMap(role => role.permissions?.data || []);
        const permission = allPermissions.find(p => p.route?.data?.path === pathname);
        if (permission?.route?.data?.title) {
            title = `${permission.route.data.title} | ${process.env.NEXT_PUBLIC_APPLICATION_NAME}`;
        }

        if (typeof document !== "undefined" && title) {
            document.title = title;
        }

    }, [pathname, roles, hasHydrated, isLoading]);

    if (!hasHydrated || isLoading) {
        return null;
    }

    if (!isAllowed) {
        notFound();
    }

    return <>{children}</>;
}
