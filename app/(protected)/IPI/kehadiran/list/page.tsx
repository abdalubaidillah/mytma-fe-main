import { Suspense } from "react";
import MainPage from "@/components/hrms/attendance/list/main-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Page() {
    return (
        <Suspense fallback={<div className="space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-64 w-full" /></div>}>
            <MainPage />
        </Suspense>
    );
}
