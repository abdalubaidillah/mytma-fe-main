"use client";

import { useMemo } from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
    PieChart,
    Pie,
    Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AttendanceRecord } from "@/lib/api-hrms";

const STATUS_COLORS: Record<string, string> = {
    Present: "#10b981",
    "Work From Home": "#3b82f6",
    "On Leave": "#8b5cf6",
    Absent: "#ef4444",
};

const STATUS_LABELS: Record<string, string> = {
    Present: "Hadir",
    "Work From Home": "WFH",
    "On Leave": "Cuti",
    Absent: "Absen",
};

export function AttendanceBarChart({
    data,
    title = "Tren Kehadiran Harian",
}: {
    data: AttendanceRecord[];
    title?: string;
}) {
    const chartData = useMemo(() => {
        if (!data || data.length === 0) return [];

        // Group by date
        const byDate: Record<
            string,
            Record<string, number>
        > = {};

        data.forEach((record) => {
            const date = record.attendance_date;
            if (!byDate[date]) {
                byDate[date] = {
                    Present: 0,
                    "Work From Home": 0,
                    "On Leave": 0,
                    Absent: 0,
                };
            }
            const status = record.status || "Present";
            byDate[date][status] = (byDate[date][status] || 0) + 1;
        });

        // Sort by date and take last 14 days
        return Object.entries(byDate)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-14)
            .map(([date, statuses]) => ({
                date: new Date(date).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                }),
                Hadir: statuses["Present"] || 0,
                WFH: statuses["Work From Home"] || 0,
                Cuti: statuses["On Leave"] || 0,
                Absen: statuses["Absent"] || 0,
            }));
    }, [data]);

    if (chartData.length === 0) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center h-[250px]">
                    <p className="text-sm text-muted-foreground">Belum ada data kehadiran</p>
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
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 11 }}
                            className="fill-muted-foreground"
                        />
                        <YAxis
                            tick={{ fontSize: 11 }}
                            className="fill-muted-foreground"
                            allowDecimals={false}
                        />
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
                        />
                        <Legend
                            wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                        />
                        <Bar dataKey="Hadir" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="WFH" stackId="a" fill="#3b82f6" />
                        <Bar dataKey="Cuti" stackId="a" fill="#8b5cf6" />
                        <Bar dataKey="Absen" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function AttendancePieChart({
    data,
    title = "Distribusi Status",
}: {
    data: AttendanceRecord[];
    title?: string;
}) {
    const pieData = useMemo(() => {
        if (!data || data.length === 0) return [];

        const counts: Record<string, number> = {};
        data.forEach((record) => {
            const status = record.status || "Present";
            counts[status] = (counts[status] || 0) + 1;
        });

        return Object.entries(counts).map(([status, count]) => ({
            name: STATUS_LABELS[status] || status,
            value: count,
            color: STATUS_COLORS[status] || "#9ca3af",
        }));
    }, [data]);

    if (pieData.length === 0) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center h-[250px]">
                    <p className="text-sm text-muted-foreground">Belum ada data</p>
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
                            innerRadius={60}
                            outerRadius={100}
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
                            formatter={(value: any) => [`${value} record`, ""]}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
