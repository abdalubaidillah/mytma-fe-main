"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
    FileText, 
    Download, 
    Filter, 
    BarChart3, 
    PieChart as PieChartIcon, 
    CalendarDays,
    Users,
    TrendingUp,
    Clock,
    Wallet,
    CalendarOff,
    Loader2,
    ClipboardCheck,
    CalendarX2,
    Inbox
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, PieChart, Pie, Cell } from "recharts";
import { fetchMonthlyAttendanceTrend, fetchLeaveTypeBreakdown, fetchEmployeeCount, fetchLeaveApplications, fetchApprovalInbox, fetchAttendance } from "@/lib/api-hrms";

const COLORS = ["#CD4849", "#f59e0b", "#3b82f6", "#10b981", "#8b5cf6", "#ec4899"];

/** Normalkan item dari berbagai sumber ke format unified untuk tabel "Aktivitas Terbaru" */
interface RecentActivityItem {
    id: string;
    name: string;
    type: "Leave" | "Attendance" | "Approval";
    date: string;
    status: string;
    employee_name?: string;
}

export default function ReportsPage({ embedded = false }: { embedded?: boolean } = {}) {
    const [period, setPeriod] = useState("6"); // months

    // Data Fetching
    const { data: employeeCount } = useQuery({
        queryKey: ["employee-count"],
        queryFn: () => fetchEmployeeCount(),
    });

    const { data: attendanceTrend, isLoading: isLoadingAttendance } = useQuery({
        queryKey: ["analytics-attendance", period],
        queryFn: () => fetchMonthlyAttendanceTrend(Number(period)),
    });

    const { data: leaveBreakdown, isLoading: isLoadingLeave } = useQuery({
        queryKey: ["analytics-leave", period],
        queryFn: () => fetchLeaveTypeBreakdown(Number(period)),
    });

    // Fetch recent leave applications (5 terbaru)
    const { data: recentLeaves, isLoading: isLoadingRecentLeaves } = useQuery({
        queryKey: ["report-recent-leaves"],
        queryFn: () => fetchLeaveApplications({ pageIndex: 0, pageSize: 5, status: "all" }),
    });

    // Fetch pending approvals (5 terbaru)
    const { data: pendingApprovals, isLoading: isLoadingApprovals } = useQuery({
        queryKey: ["report-pending-approvals"],
        queryFn: () => fetchApprovalInbox({ status: "pending", limit: 5 }),
    });

    // Fetch recent attendance records (5 terbaru)
    const { data: recentAttendance, isLoading: isLoadingRecentAttendance } = useQuery({
        queryKey: ["report-recent-attendance"],
        queryFn: () => fetchAttendance({ limit: 5 }),
    });

    const isLoadingActivity = isLoadingRecentLeaves || isLoadingApprovals || isLoadingRecentAttendance;

    // Gabungkan semua data menjadi unified activity list
    const recentActivity = useMemo<RecentActivityItem[]>(() => {
        const items: RecentActivityItem[] = [];

        // Leave applications
        if (recentLeaves?.data) {
            recentLeaves.data.forEach(leave => {
                items.push({
                    id: leave.name,
                    name: `Pengajuan Cuti ${leave.leave_type || ""}${leave.employee_name ? " — " + leave.employee_name : ""}`,
                    type: "Leave",
                    date: leave.from_date || leave.posting_date || "",
                    status: leave.status,
                    employee_name: leave.employee_name,
                });
            });
        }

        // Pending approvals
        if (pendingApprovals?.items) {
            pendingApprovals.items.forEach(item => {
                // Hindari duplikat jika sudah ada dari leave
                if (items.some(i => i.id === item.name)) return;
                items.push({
                    id: item.name,
                    name: item.summary || `${item.category === "leave" ? "Pengajuan Cuti" : "Koreksi Kehadiran"} — ${item.employee_name}`,
                    type: "Approval",
                    date: item.submitted_on || "",
                    status: "Pending",
                    employee_name: item.employee_name,
                });
            });
        }

        // Recent attendance
        if (recentAttendance) {
            recentAttendance.forEach(att => {
                items.push({
                    id: att.name,
                    name: `Kehadiran ${att.employee_name || att.employee} — ${att.status}`,
                    type: "Attendance",
                    date: att.attendance_date || "",
                    status: att.status,
                    employee_name: att.employee_name,
                });
            });
        }

        // Sort by date descending, ambil 10 terbaru
        items.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        return items.slice(0, 10);
    }, [recentLeaves, pendingApprovals, recentAttendance]);

    // Formatting Data for Recharts
    const attendanceData = useMemo(() => {
        // Trik aman: Ambil array murni, atau ekstrak dari object 'message' bawaan Frappe
        const safeArray = Array.isArray(attendanceTrend) ? attendanceTrend : ((attendanceTrend as any)?.message || []);
        
        if (!Array.isArray(safeArray) || safeArray.length === 0) return [];
        
        return safeArray.map(item => ({
            name: item.month, // "YYYY-MM"
            Hadir: (item.hadir || 0) + (item.terlambat || 0),
            Cuti: item.cuti || 0,
        }));
    }, [attendanceTrend]);

    const leaveData = useMemo(() => {
        const safeArray = Array.isArray(leaveBreakdown) ? leaveBreakdown : ((leaveBreakdown as any)?.message || []);
        
        if (!Array.isArray(safeArray) || safeArray.length === 0) return [];
        
        return safeArray.map(item => ({
            name: item.leave_type,
            value: item.total_days || item.total_requests || 0,
        })).filter(item => item.value > 0);
    }, [leaveBreakdown]);

    const totalLeaveDays = useMemo(() => {
        return leaveData.reduce((acc, curr) => acc + curr.value, 0);
    }, [leaveData]);

    // Calculate Average Attendance
    const avgAttendance = useMemo(() => {
        const safeArray = Array.isArray(attendanceTrend) ? attendanceTrend : ((attendanceTrend as any)?.message || []);
        
        if (!Array.isArray(safeArray) || safeArray.length === 0) return 0;
        
        let totalHadir = 0;
        let totalAll = 0;
        
        safeArray.forEach(item => {
            totalHadir += (item.hadir || 0);
            totalAll += (item.hadir || 0) + (item.cuti || 0) + (item.terlambat || 0);
        });
        
        return totalAll > 0 ? ((totalHadir / totalAll) * 100).toFixed(1) : "0";
    }, [attendanceTrend]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    {!embedded && (
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Laporan & Analitik</h1>
                    )}
                    <p className="text-muted-foreground text-sm">Tinjauan komprehensif data HR perusahaan.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Select value={period} onValueChange={setPeriod}>
                        <SelectTrigger className="w-[180px]">
                            <CalendarDays className="w-4 h-4 mr-2 text-slate-500 dark:text-slate-400" />
                            <SelectValue placeholder="Pilih Periode" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="3">3 Bulan Terakhir</SelectItem>
                            <SelectItem value="6">6 Bulan Terakhir</SelectItem>
                            <SelectItem value="12">12 Bulan Terakhir</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" className="gap-2">
                        <Filter className="w-4 h-4" />
                        Filter
                    </Button>
                </div>
            </div>

            {/* Top Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Karyawan</p>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
                                    {employeeCount?.active ?? employeeCount?.total ?? 0}
                                </h3>
                            </div>
                            <div className="p-2 bg-blue-50 rounded-lg">
                                <Users className="w-5 h-5 text-blue-600" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-sm">
                            {((employeeCount as any)?.new_this_month || 0) > 0 ? (
                                <>
                                    <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                                    <span className="text-green-600 font-medium">+{(employeeCount as any).new_this_month}</span>
                                    <span className="text-slate-500 dark:text-slate-400 ml-1">bulan ini</span>
                                </>
                            ) : (
                                <span className="text-slate-500 dark:text-slate-400">Karyawan aktif</span>
                            )}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Rata-rata Kehadiran</p>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">{avgAttendance}%</h3>
                            </div>
                            <div className="p-2 bg-green-50 rounded-lg">
                                <Clock className="w-5 h-5 text-green-600" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-sm">
                            <span className="text-slate-500 dark:text-slate-400">Dalam {period} bulan terakhir</span>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Cuti Diambil</p>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">{totalLeaveDays} Hari</h3>
                            </div>
                            <div className="p-2 bg-orange-50 rounded-lg">
                                <CalendarOff className="w-5 h-5 text-orange-600" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-sm">
                            <span className="text-slate-500 dark:text-slate-400">Dalam {period} bulan terakhir</span>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Cost Center</p>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">Rp -</h3>
                            </div>
                            <div className="p-2 bg-purple-50 rounded-lg">
                                <Wallet className="w-5 h-5 text-purple-600" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-sm">
                            <span className="text-slate-500 dark:text-slate-400">Modul Payroll belum aktif</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="text-base font-semibold flex items-center gap-2">
                                    <BarChart3 className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                    Tren Kehadiran Bulanan
                                </CardTitle>
                                <CardDescription>Kehadiran dan Cuti dalam {period} bulan terakhir.</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {isLoadingAttendance ? (
                            <div className="h-[300px] w-full flex items-center justify-center">
                                <Loader2 className="h-8 w-8 text-slate-400 animate-spin" />
                            </div>
                        ) : (
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={attendanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                                        <RechartsTooltip 
                                            cursor={{ fill: 'hsl(var(--muted))', opacity: 0.15 }}
                                            contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        />
                                        <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                                        <Bar dataKey="Hadir" fill="#10b981" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="Cuti" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="md:col-span-1">
                    <CardHeader>
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <PieChartIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            Distribusi Cuti
                        </CardTitle>
                        <CardDescription>Berdasarkan cuti yang diambil.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoadingLeave ? (
                            <div className="h-[250px] w-full flex items-center justify-center">
                                <Loader2 className="h-8 w-8 text-slate-400 animate-spin" />
                            </div>
                        ) : leaveData.length === 0 ? (
                            <div className="h-[250px] w-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                                Tidak ada data cuti
                            </div>
                        ) : (
                            <>
                                <div className="h-[250px] w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={leaveData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {leaveData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <RechartsTooltip 
                                                contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="flex flex-wrap justify-center gap-4 mt-4">
                                    {leaveData.map((item, index) => (
                                        <div key={item.name} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                                            {item.name} ({item.value})
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Aktivitas Terbaru — data real dari ERP */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        Aktivitas Terbaru
                    </CardTitle>
                    <CardDescription>Data terkini dari pengajuan cuti, kehadiran, dan approval di ERP.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    {isLoadingActivity ? (
                        <div className="h-[200px] flex items-center justify-center">
                            <Loader2 className="h-6 w-6 text-slate-400 animate-spin" />
                        </div>
                    ) : recentActivity.length === 0 ? (
                        <div className="h-[200px] flex flex-col items-center justify-center text-sm text-slate-500 dark:text-slate-400 gap-2">
                            <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                            Belum ada aktivitas tercatat
                        </div>
                    ) : (
                        <div className="divide-y border-t">
                            {recentActivity.map((item) => (
                                <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2 rounded-md ${
                                            item.type === "Leave" ? "bg-orange-50 dark:bg-orange-950/30" :
                                            item.type === "Attendance" ? "bg-blue-50 dark:bg-blue-950/30" :
                                            "bg-purple-50 dark:bg-purple-950/30"
                                        }`}>
                                            {item.type === "Leave" ? (
                                                <CalendarX2 className={`w-5 h-5 text-orange-600 dark:text-orange-400`} />
                                            ) : item.type === "Attendance" ? (
                                                <ClipboardCheck className={`w-5 h-5 text-blue-600 dark:text-blue-400`} />
                                            ) : (
                                                <FileText className={`w-5 h-5 text-purple-600 dark:text-purple-400`} />
                                            )}
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-slate-900 dark:text-slate-50 text-sm">{item.name}</h4>
                                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                <span>{item.type === "Leave" ? "Cuti" : item.type === "Attendance" ? "Kehadiran" : "Approval"}</span>
                                                <span>•</span>
                                                <span>{item.id}</span>
                                                <span>•</span>
                                                <span>{item.date}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {item.status === "Approved" ? (
                                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-800">Disetujui</Badge>
                                        ) : item.status === "Open" || item.status === "Pending" ? (
                                            <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800">Menunggu</Badge>
                                        ) : item.status === "Rejected" ? (
                                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800">Ditolak</Badge>
                                        ) : item.status === "Present" ? (
                                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-800">Hadir</Badge>
                                        ) : item.status === "Absent" ? (
                                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800">Absen</Badge>
                                        ) : item.status === "On Leave" ? (
                                            <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800">Cuti</Badge>
                                        ) : item.status === "Half Day" ? (
                                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/30 dark:text-yellow-400 dark:border-yellow-800">Setengah Hari</Badge>
                                        ) : (
                                            <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-950/30 dark:text-slate-400 dark:border-slate-700">{item.status}</Badge>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}