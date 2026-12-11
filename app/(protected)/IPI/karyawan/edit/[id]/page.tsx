"use client";

import { useQuery } from "@tanstack/react-query";
import EmployeeForm from "@/components/hrms/employees/employee-form";
import { fetchEmployeeDetail } from "@/lib/api-hrms";
import { Skeleton } from "@/components/ui/skeleton";
import { use } from "react";

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const decodedId = decodeURIComponent(id);

    // Fetch full employee detail for editing
    const { data: detailData, isLoading } = useQuery({
        queryKey: ["employee-detail", decodedId],
        queryFn: () => fetchEmployeeDetail(decodedId),
        enabled: !!decodedId,
    });

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-12 w-64" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    const employee = detailData?.employee;

    if (!employee) {
        return <div>Data karyawan tidak ditemukan.</div>;
    }

    return (
        <EmployeeForm initialData={employee} recentActivity={detailData?.recent_activity} />
    );
}
