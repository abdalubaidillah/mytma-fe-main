"use client";

import useProfile from "@/hooks/zustand/use-profile";
import useRoles from "@/hooks/zustand/use-roles";
import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";

export function TanstackQueryProviders({
    children
}: Readonly<{
    children: React.ReactNode;
}>) {
    const router = useRouter();

    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 1000 * 60 * 5, // 5 minutes
                gcTime: 1000 * 60 * 10, // 10 minutes
                retry: (failureCount, error) => {
                    if (error.message === "Unauthorized" || error.message === "401") {
                        fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + "/api/auth/logout", {
                            method: "POST",
                        }).then(() => {
                            useProfile.persist.clearStorage();
                            useRoles.persist.clearStorage();
                            router.replace("/auth/login");
                        });

                        return false;
                    }

                    return failureCount < 3;
                },
            },
        },
    });

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
}