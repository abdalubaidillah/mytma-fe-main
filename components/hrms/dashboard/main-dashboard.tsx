"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
    Users,
    CalendarCheck,
    CalendarOff,
    UserCheck,
    AlertCircle,
    Activity,
    ArrowRight,
    LayoutDashboard,
    BarChart3,
} from "lucide-react";

import MainPageAttendance from "@/components/hrms/attendance/main-page";
import LeaveMainDashboard from "@/components/hrms/leave/main-dashboard";
import ReportsPage from "@/components/hrms/reports/main-page";

import useProfile from "@/hooks/zustand/use-profile";
import {
    fetchDashboardSummary,
    fetchMonthlyAttendanceTrend,
    fetchAttendance,
    fetchEmployees,
    type Employee,
} from "@/lib/api-hrms";

// ─── Stat Card ───────────────────────────────────────────────────────
function DashboardStatCard({
    title,
    value,
    icon: Icon,
    iconBg,
    iconColor,
    loading,
    subtitle,
    href,
}: {
    title: string;
    value: number | string;
    icon: React.ElementType;
    iconBg: string;
    iconColor: string;
    loading?: boolean;
    subtitle?: string;
    href?: string;
}) {
    const content = (
        <Card className="py-4 hover:shadow-md transition-all cursor-pointer group h-full border-muted/60">
            <CardContent className="px-5 pt-0 h-full flex flex-col justify-center">
                <div className="flex items-start justify-between">
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">{title}</p>
                        {loading ? (
                            <Skeleton className="h-8 w-20 mt-1" />
                        ) : (
                            <div className="text-3xl font-bold tracking-tight text-foreground">{value}</div>
                        )}
                        {subtitle && (
                            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
                        )}
                    </div>
                    <div className={`p-3 rounded-2xl ${iconBg} group-hover:scale-110 transition-transform`}>
                        <Icon className={`h-6 w-6 ${iconColor}`} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    if (href) {
        return <Link href={href} className="block h-full">{content}</Link>;
    }
    return content;
}


// ─── Attendance Summary ──────────────────────────────────────────────
function AttendanceSummaryCard({
    attendanceSummary,
    trendData,
    loading,
}: {
    attendanceSummary?: any;
    trendData?: any[];
    loading: boolean;
}) {
    const router = useRouter();
    const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

    // Pie Chart Data (Today)
    const stats = useMemo(() => {
        return {
            present: (attendanceSummary?.hadir ?? 0) + (attendanceSummary?.terlambat ?? 0),
            wfh: 0, // Backend summary doesn't separate WFH currently
            absent: attendanceSummary?.alpha ?? 0,
            onLeave: attendanceSummary?.cuti ?? 0,
        };
    }, [attendanceSummary]);

    const legendItems = [
        {
            label: "Hadir",
            val: stats.present,
            color: "bg-emerald-500",
            chartColor: "#10b981",
            href: "/hrms/attendance/list?status=Present&date=today",
            description: "Daftar Hadir Hari Ini",
        },
        {
            label: "Absen",
            val: stats.absent,
            color: "bg-red-500",
            chartColor: "#ef4444",
            href: "/hrms/attendance/list?status=Absent&date=today",
            description: "Daftar Absen Hari Ini",
        },
        {
            label: "Cuti / Izin",
            val: stats.onLeave,
            color: "bg-purple-500",
            chartColor: "#8b5cf6",
            href: "/hrms/attendance/list?status=On Leave&date=today",
            description: "Daftar Cuti / Izin Hari Ini",
        },
    ];

    const pieData = legendItems
        .filter((item) => item.val > 0)
        .map((item) => ({
            name: item.label,
            value: item.val,
            color: item.chartColor,
            href: item.href,
        }));

    const hasTodayData = pieData.reduce((acc, curr) => acc + curr.value, 0) > 0;

    // Trend Data
    const mappedTrendData = useMemo(() => {
        if (!trendData || trendData.length === 0) return [];
        return trendData.map((t) => {
            const dateObj = new Date(`${t.month}-01`);
            return {
                date: dateObj.toLocaleDateString("id-ID", { month: "short", year: "numeric" }),
                hadir: t.hadir + t.terlambat,
            };
        });
    }, [trendData]);

    return (
        <Card className="h-full shadow-sm border-muted/60">
            <CardHeader className="pb-2 border-b">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-500" />
                    Ringkasan Kehadiran
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
                {loading ? (
                    <Skeleton className="h-[280px] w-full" />
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                        {/* Breakdown */}
                        <div>
        
                            {!hasTodayData ? (
                                <div className="flex flex-col items-center justify-center h-[220px] text-muted-foreground">
                                    <AlertCircle className="h-8 w-8 mb-2 opacity-40" />
                                    <p className="text-xs">Belum ada data hari ini</p>
                                </div>
                            ) : (
                                <div className="flex items-center gap-8 h-[220px]">
                                    <div className="w-[180px] h-[180px] shrink-0">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={pieData}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={55}
                                                    outerRadius={80}
                                                    paddingAngle={3}
                                                    dataKey="value"
                                                    cursor="pointer"
                                                    onClick={(entry) => {
                                                        if (entry?.href) router.push(entry.href);
                                                    }}
                                                >
                                                    {pieData.map((entry, index) => {
                                                        const isHovered = hoveredLabel === entry.name;
                                                        return (
                                                            <Cell
                                                                key={`cell-${index}`}
                                                                fill={entry.color}
                                                                stroke={isHovered ? "hsl(var(--foreground))" : "none"}
                                                                strokeWidth={isHovered ? 2 : 0}
                                                                opacity={hoveredLabel && !isHovered ? 0.5 : 1}
                                                                className="transition-all duration-200 cursor-pointer"
                                                            />
                                                        );
                                                    })}
                                                </Pie>
                                                <Tooltip
                                                    content={({ active, payload }) => {
                                                        if (active && payload && payload.length) {
                                                            const item = payload[0];
                                                            return (
                                                                <div className="text-xs font-semibold text-foreground pointer-events-none select-none">
                                                                    {item.name} : {item.value}
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        {legendItems.map((item) => {
                                            const isHovered = hoveredLabel === item.label;
                                            return (
                                                <Link
                                                    key={item.label}
                                                    href={item.href}
                                                    title={`Klik untuk melihat ${item.description}`}
                                                    onMouseEnter={() => setHoveredLabel(item.label)}
                                                    onMouseLeave={() => setHoveredLabel(null)}
                                                    className={`flex items-center justify-between text-sm px-3 py-2 rounded-lg transition-all cursor-pointer group border ${
                                                        isHovered
                                                            ? "bg-slate-100 dark:bg-zinc-800/90 border-slate-300 dark:border-zinc-700 shadow-xs"
                                                            : "hover:bg-slate-50 dark:hover:bg-zinc-900/60 border-transparent"
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-2.5 text-muted-foreground group-hover:text-foreground font-medium transition-colors">
                                                        <span className={`h-2.5 w-2.5 rounded-full ${item.color} shrink-0 group-hover:scale-125 transition-transform`} />
                                                        {item.label}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-semibold text-foreground">{item.val}</span>
                                                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all opacity-0 group-hover:opacity-100" />
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Trend */}
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground mb-4">Trend (6 Bulan)</h3>
                            {mappedTrendData.length === 0 ? (
                                <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
                                    Belum ada data trend
                                </div>
                            ) : (
                                <div className="h-[220px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={mappedTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" opacity={0.3} vertical={false} />
                                            <XAxis dataKey="date" tick={{ fontSize: 11 }} className="fill-muted-foreground" axisLine={false} tickLine={false} />
                                            <YAxis
                                                tick={{ fontSize: 11 }}
                                                className="fill-muted-foreground"
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: "hsl(var(--card))",
                                                    borderColor: "hsl(var(--border))",
                                                    borderRadius: "8px",
                                                    fontSize: "12px",
                                                    color: "hsl(var(--foreground))",
                                                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                                                }}
                                                itemStyle={{
                                                    color: "hsl(var(--foreground))",
                                                }}
                                                labelStyle={{
                                                    color: "hsl(var(--foreground))",
                                                }}
                                                formatter={(value: any) => [value, "Total Kehadiran"]}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="hadir"
                                                stroke="#3b82f6"
                                                strokeWidth={2}
                                                fillOpacity={1}
                                                fill="url(#colorRate)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
// ─── Main Dashboard ──────────────────────────────────────────────────
export default function MainDashboard() {
    const { isLoading: profileLoading, hasHydrated } = useProfile();
    const router = useRouter();
    const searchParams = useSearchParams();

    const currentTabParam = searchParams.get("tab") || "overview";
    const validTabs = ["overview", "attendance", "leave", "reports"];
    const activeTab = validTabs.includes(currentTabParam) ? currentTabParam : "overview";

    const handleTabChange = (val: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (val === "overview") {
            params.delete("tab");
        } else {
            params.set("tab", val);
        }
        const query = params.toString();
        router.replace(`/dashboard${query ? `?${query}` : ""}`, { scroll: false });
    };

    const { data: summary, isLoading: summaryLoading } = useQuery({
        queryKey: ["dashboard-summary"],
        queryFn: () => fetchDashboardSummary(),
        staleTime: 2 * 60 * 1000,
    });

    const { data: trendData, isLoading: trendLoading } = useQuery({
        queryKey: ["attendance-trend"],
        queryFn: () => fetchMonthlyAttendanceTrend(6),
        staleTime: 5 * 60 * 1000,
    });

    const todayStr = new Date().toISOString().split("T")[0];
    const { data: attendanceList, isLoading: attendanceLoading } = useQuery({
        queryKey: ["attendance-list", "today", todayStr],
        queryFn: () => fetchAttendance({ from_date: todayStr, to_date: todayStr, limit: 10000 }),
        staleTime: 5 * 60 * 1000,
    });

    const { data: employees, isLoading: employeesLoading } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
        staleTime: 5 * 60 * 1000,
    });

    const isOverviewLoading = summaryLoading || attendanceLoading;

    // Use local attendance list for stats to match Daftar Kehadiran exactly
    const localStats = useMemo(() => {
        if (!attendanceList) return null;
        
        const isPresentStatus = (status: string) => status !== "Absent" && status !== "Tidak Hadir" && status !== "On Leave" && status !== "Cuti";
        
        const totalPresent = attendanceList.filter((i) => isPresentStatus(i.status)).length;
        const absent = attendanceList.filter((i) => i.status === "Absent" || i.status === "Tidak Hadir").length;
        const onLeave = attendanceList.filter((i) => i.status === "On Leave" || i.status === "Cuti").length;
        
        return {
            todayPresent: totalPresent,
            todayLeave: onLeave,
            attSummary: {
                hadir: totalPresent,
                terlambat: 0,
                alpha: absent,
                cuti: onLeave
            }
        };
    }, [attendanceList]);

    const activeEmployeesCount = useMemo(() => {
        if (!employees || employees.length === 0) return 0;
        const activeList = employees.filter((e) => e.status === "Active" || e.status === "Aktif");
        return activeList.length > 0 ? activeList.length : employees.length;
    }, [employees]);

    const todayPresent = localStats ? localStats.todayPresent : (summary?.present_today ?? 0);
    const todayLeave = localStats ? localStats.todayLeave : (summary?.on_leave_today ?? 0);
    const activeEmployees = summary?.employees ?? activeEmployeesCount;
    const pendingApprovalCount = summary?.pending_approval ?? 0;
    const attSummary = localStats ? localStats.attSummary : (summary?.attendance_summary ?? {});

    const presentPercentage = activeEmployees
        ? Math.round((todayPresent / activeEmployees) * 100)
        : 0;

    return (
        <div className="w-full space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header with Title and Tabs */}
            <div className="flex flex-col gap-4 border-b border-border pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            Pusat pemantauan, kehadiran, cuti, dan analitik data HR terpadu
                        </p>
                    </div>
                </div>

                <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                    <TabsList variant="underline" className="w-full justify-start border-border gap-6 flex-wrap">
                        <TabsTrigger variant="underline" value="overview" className="px-1 text-sm font-medium gap-2">
                            <LayoutDashboard className="h-4 w-4" />
                            Ringkasan
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="attendance" className="px-1 text-sm font-medium gap-2">
                            <CalendarCheck className="h-4 w-4" />
                            Kehadiran
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="leave" className="px-1 text-sm font-medium gap-2">
                            <CalendarOff className="h-4 w-4" />
                            Cuti
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="reports" className="px-1 text-sm font-medium gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Laporan & Analitik
                        </TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* Tab Contents */}
            {activeTab === "overview" && (
                <div className="space-y-6 animate-in fade-in duration-300">
                    {isOverviewLoading ? (
                        <div className="space-y-6">
                            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {[...Array(4)].map((_, i) => (
                                    <Skeleton key={i} className="h-32 w-full" />
                                ))}
                            </div>
                            <Skeleton className="h-[350px] w-full" />
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <DashboardStatCard
                                    title="Karyawan"
                                    value={activeEmployees}
                                    icon={Users}
                                    iconBg="bg-blue-100/60 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                                    iconColor="text-blue-600 dark:text-blue-400"
                                    loading={summaryLoading || employeesLoading}
                                    subtitle="Total karyawan aktif"
                                    href="/hrms/employees"
                                />
                                <DashboardStatCard
                                    title="Hadir Hari Ini"
                                    value={todayPresent}
                                    icon={UserCheck}
                                    iconBg="bg-emerald-100/60 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400"
                                    iconColor="text-emerald-600 dark:text-emerald-400"
                                    loading={summaryLoading}
                                    subtitle={`${presentPercentage}%`}
                                    href="/hrms/attendance/list?status=Present&date=today"
                                />
                                <DashboardStatCard
                                    title="Cuti Hari Ini"
                                    value={todayLeave}
                                    icon={CalendarCheck}
                                    iconBg="bg-violet-100/60 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400"
                                    iconColor="text-violet-600 dark:text-violet-400"
                                    loading={summaryLoading}
                                    subtitle="Hari ini"
                                    href="/hrms/attendance/list?status=On Leave&date=today"
                                />
                                <DashboardStatCard
                                    title="Persetujuan"
                                    value={pendingApprovalCount}
                                    icon={AlertCircle}
                                    iconBg="bg-orange-100/60 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400"
                                    iconColor="text-orange-600 dark:text-orange-400"
                                    loading={summaryLoading}
                                    subtitle="Persetujuan cuti dan lainnya"
                                    href="/hrms/approvals"
                                />
                            </div>

                            <div className="w-full">
                                <AttendanceSummaryCard
                                    attendanceSummary={attSummary}
                                    trendData={trendData}
                                    loading={summaryLoading || trendLoading}
                                />
                            </div>
                        </>
                    )}
                </div>
            )}

            {activeTab === "attendance" && (
                <div className="animate-in fade-in duration-300">
                    <MainPageAttendance embedded />
                </div>
            )}

            {activeTab === "leave" && (
                <div className="animate-in fade-in duration-300">
                    <LeaveMainDashboard embedded />
                </div>
            )}

            {activeTab === "reports" && (
                <div className="animate-in fade-in duration-300">
                    <ReportsPage embedded />
                </div>
            )}
        </div>
    );
}
