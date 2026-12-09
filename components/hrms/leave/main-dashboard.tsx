"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchLeaveStats, fetchLeaveApplications } from "@/lib/api-hrms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, CheckCircle2, Clock, XCircle, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function MainDashboard({ embedded = false }: { embedded?: boolean } = {}) {
    const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery({
        queryKey: ["leave-stats"],
        queryFn: () => fetchLeaveStats(),
    });

    const { data: recentLeaves, isLoading: leavesLoading } = useQuery({
        queryKey: ["leave-applications-recent"],
        queryFn: () => fetchLeaveApplications({ pageIndex: 0, pageSize: 5 }),
    });

    // Pastikan total pengajuan konsisten dengan penjumlahan status yang ditampilkan
    const computedStats = stats
        ? {
              ...stats,
              total:
                  (stats.approved ?? 0) + (stats.open ?? 0) + (stats.rejected ?? 0) > 0
                      ? (stats.approved ?? 0) + (stats.open ?? 0) + (stats.rejected ?? 0)
                      : stats.total,
          }
        : undefined;

    return (
        <div className="w-full space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col gap-1">
                {!embedded && (
                    <h1 className="text-2xl font-bold tracking-tight uppercase">DASHBOARD CUTI</h1>
                )}
                <p className="text-muted-foreground text-sm">
                    Ringkasan data permohonan cuti karyawan.
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Pengajuan</CardTitle>
                        <CalendarDays className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {statsLoading ? <Skeleton className="h-8 w-16" /> : computedStats?.total || 0}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Disetujui</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {statsLoading ? <Skeleton className="h-8 w-16" /> : computedStats?.approved || 0}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Menunggu Persetujuan</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            {statsLoading ? <Skeleton className="h-8 w-16" /> : computedStats?.open || 0}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Ditolak</CardTitle>
                        <XCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                            {statsLoading ? <Skeleton className="h-8 w-16" /> : computedStats?.rejected || 0}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 grid-cols-1">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle>Pengajuan Cuti Terbaru</CardTitle>
                        <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-foreground" asChild>
                            <Link href="/hrms/leave/applications">
                                Lihat Semua <ArrowRight className="h-4 w-4" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {leavesLoading ? (
                            <div className="space-y-4">
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {recentLeaves?.data?.map((leave: any) => (
                                    <div key={leave.name} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                                        <div className="space-y-1">
                                            <p className="text-sm font-medium leading-none">{leave.employee_name}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {leave.leave_type} ({leave.from_date} s/d {leave.to_date})
                                            </p>
                                        </div>
                                        <div>
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                leave.status === "Approved" ? "bg-green-100 text-green-700" :
                                                leave.status === "Rejected" ? "bg-red-100 text-red-700" :
                                                "bg-orange-100 text-orange-700"
                                            }`}>
                                                {leave.leave_type} ({leave.status === "Open" ? "Menunggu" : leave.status === "Approved" ? "Disetujui" : leave.status === "Rejected" ? "Ditolak" : leave.status})
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                {(!recentLeaves?.data || recentLeaves.data.length === 0) && (
                                    <p className="text-sm text-muted-foreground text-center py-4">Belum ada pengajuan cuti.</p>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
