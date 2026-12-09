"use client";

import { Suspense } from "react";
import MainDashboard from "@/components/hrms/dashboard/main-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export default function Page() {
    return (
        <Suspense
            fallback={
                <div className="w-full space-y-6">
                    <Skeleton className="h-8 w-64" />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[...Array(4)].map((_, i) => (
                            <Skeleton key={i} className="h-32 w-full" />
                        ))}
                    </div>
                    <Skeleton className="h-[350px] w-full" />
                </div>
            }
        >
            <MainDashboard />
        </Suspense>
    );
}
