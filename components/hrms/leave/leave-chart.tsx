"use client";

import { useMemo } from "react";
import {
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,
    Tooltip,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LeaveApplication } from "@/lib/api-hrms";

const LEAVE_TYPE_COLORS = [
    "#3b82f6", // blue
    "#10b981", // emerald
    "#f59e0b", // amber
    "#ef4444", // red
    "#8b5cf6", // violet
    "#ec4899", // pink
    "#06b6d4", // cyan
    "#84cc16", // lime
];

export function LeaveTypePieChart({
    data,
    title = "Distribusi Jenis Cuti",
}: {
    data: LeaveApplication[];
    title?: string;
}) {
    const pieData = useMemo(() => {
        if (!data || data.length === 0) return [];

        const byType: Record<string, number> = {};
        data.forEach((leave) => {
            const type = leave.leave_type || "Lainnya";
            byType[type] = (byType[type] || 0) + (leave.total_leave_days || 1);
        });

        return Object.entries(byType)
            .map(([name, value], i) => ({
                name,
                value,
                color: LEAVE_TYPE_COLORS[i % LEAVE_TYPE_COLORS.length],
            }))
            .sort((a, b) => b.value - a.value);
    }, [data]);

    if (pieData.length === 0) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center h-[280px]">
                    <p className="text-sm text-muted-foreground">Belum ada data cuti</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                        <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={95}
                            paddingAngle={3}
                            dataKey="value"
                            label={({ name, percent }: any) =>
                                `${name || ""} ${((percent || 0) * 100).toFixed(0)}%`
                            }
                            labelLine={{ strokeWidth: 1 }}
                        >
                            {pieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "hsl(var(--card))",
                                borderColor: "hsl(var(--border))",
                                borderRadius: "8px",
                                fontSize: "12px",
                                color: "hsl(var(--foreground))",
                            }}
                            itemStyle={{
                                color: "hsl(var(--foreground))",
                            }}
                            labelStyle={{
                                color: "hsl(var(--foreground))",
                            }}
                            formatter={(value: any) => [`${value} hari`, ""]}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function LeaveMonthlyBarChart({
    data,
    title = "Tren Cuti Bulanan",
}: {
    data: LeaveApplication[];
    title?: string;
}) {
    const chartData = useMemo(() => {
        if (!data || data.length === 0) return [];

        const byMonth: Record<string, { approved: number; pending: number; rejected: number }> = {};

        data.forEach((leave) => {
            const date = leave.from_date || leave.posting_date;
            if (!date) return;
            const d = new Date(date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

            if (!byMonth[key]) {
                byMonth[key] = { approved: 0, pending: 0, rejected: 0 };
            }

            const days = leave.total_leave_days || 1;
            if (leave.status === "Approved") byMonth[key].approved += days;
            else if (leave.status === "Open") byMonth[key].pending += days;
            else if (leave.status === "Rejected") byMonth[key].rejected += days;
        });

        return Object.entries(byMonth)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-6)
            .map(([month, stats]) => ({
                month: new Date(month + "-01").toLocaleDateString("id-ID", {
                    month: "short",
                    year: "2-digit",
                }),
                Disetujui: stats.approved,
                Pending: stats.pending,
                Ditolak: stats.rejected,
            }));
    }, [data]);

    if (chartData.length === 0) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center h-[280px]">
                    <p className="text-sm text-muted-foreground">Belum ada data cuti</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" opacity={0.3} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                        <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" allowDecimals={false} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "hsl(var(--card))",
                                borderColor: "hsl(var(--border))",
                                borderRadius: "8px",
                                fontSize: "12px",
                                color: "hsl(var(--foreground))",
                            }}
                            itemStyle={{
                                color: "hsl(var(--foreground))",
                            }}
                            labelStyle={{
                                color: "hsl(var(--foreground))",
                            }}
                            formatter={(value: any) => [`${value} hari`, ""]}
                        />
                        <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                        <Bar dataKey="Disetujui" fill="#10b981" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="Pending" fill="#f59e0b" />
                        <Bar dataKey="Ditolak" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
