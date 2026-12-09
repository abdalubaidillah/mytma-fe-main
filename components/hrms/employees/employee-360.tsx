"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, User, Building, MapPin, Phone, Mail, Calendar, Clock, Briefcase, FileText, Pencil, CheckCircle2, XCircle, AlertCircle, Activity, History, LogIn, LogOut, Info, UserCheck, CalendarDays, ArrowUpDown, ArrowUp, ArrowDown, ClipboardList } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PeriodFilter, YEARS } from "@/components/ui/period-filter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchEmployeeDetail, fetchAuditTrail, fetchAttendance, fetchLeaveBalance, fetchLeaveAllocations, fetchLeaveApplications, fetchEmployeeCheckins, fetchLeaveTypes, type EmployeeDetail, type AuditTrailEntry } from "@/lib/api-hrms";
import { getActionMeta, getPerformerName, AuditDetailView, cleanAuditText } from "@/components/hrms/settings/audit-trail/audit-trail-utils";

// ─── Helper ─────────────────────────────────────────────────────────
function formatDate(d?: string) {
    if (!d) return "-";
    const parts = d.split("T")[0].split(" ")[0].split("-");
    if (parts.length === 3 && parts[0].length === 4) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    try {
        return new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
    } catch { return d; }
}

function timeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    if (diffMin < 1) return "Baru saja";
    if (diffMin < 60) return `${diffMin} menit lalu`;
    if (diffHour < 24) return `${diffHour} jam lalu`;
    if (diffDay < 7) return `${diffDay} hari lalu`;
    return formatDate(dateStr);
}

function formatLogTime(timeStr?: string): string | null {
    if (!timeStr) return null;
    const parts = timeStr.trim().split(" ");
    const timePart = parts.length > 1 ? parts[1] : parts[0];
    const timeSegments = timePart.split(":");
    if (timeSegments.length >= 2) {
        return `${timeSegments[0]}:${timeSegments[1]}`;
    }
    return timePart;
}

function getRecentActivityMeta(
    act: any,
    att: any,
    inLog: any,
    outLog: any,
    leaveApp: any,
    auditEntry?: any,
    defaultEmployeeName?: string
) {
    const auditActor = auditEntry ? getPerformerName(auditEntry) : "";
    const empName = leaveApp?.employee_name || act.employee_name || defaultEmployeeName || "Karyawan";

    if (act.type === "leave") {
        const leaveType = leaveApp?.leave_type || act.leave_type || "Cuti";
        const days = leaveApp?.total_leave_days || act.total_leave_days;
        const fromDate = leaveApp?.from_date || act.from_date || act.date;
        const toDate = leaveApp?.to_date || act.to_date || act.date;
        const descReason = leaveApp?.description || act.description;
        const status = act.status || leaveApp?.status || "Open";

        let title = `Pengajuan ${leaveType}`;
        let badgeLabel = "Menunggu";
        let badgeClass = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900";
        let description = "";

        const periodStr = fromDate
            ? (toDate && toDate !== fromDate ? `${formatDate(fromDate)} s/d ${formatDate(toDate)}` : formatDate(fromDate))
            : "";
        const daysStr = days ? `${days} hari` : "";

        const fallbackApprover = leaveApp?.leave_approver_name || leaveApp?.approved_by || leaveApp?.leave_approver || act.leave_approver || "";
        const approver = (auditActor && auditActor !== "Sistem") ? auditActor : (fallbackApprover || leaveApp?.modified_by || "");

        if (status === "Approved" || status === "Disetujui") {
            title = "Pengajuan Cuti Disetujui";
            badgeLabel = "Disetujui";
            badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
            const approverText = approver ? ` oleh ${approver}` : "";
            description = `Pengajuan cuti ${leaveType}${daysStr ? ` (${daysStr})` : ""} oleh ${empName} telah disetujui${approverText}${periodStr ? ` untuk periode ${periodStr}` : ""}.`;
        } else if (status === "Rejected" || status === "Ditolak") {
            title = "Pengajuan Cuti Ditolak";
            badgeLabel = "Ditolak";
            badgeClass = "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900";
            const approverText = approver ? ` oleh ${approver}` : "";
            description = `Pengajuan ${leaveType}${daysStr ? ` (${daysStr})` : ""} oleh ${empName} ditolak${approverText}.`;
        } else if (status === "Cancelled" || status === "Dibatalkan") {
            title = "Pengajuan Cuti Dibatalkan";
            badgeLabel = "Dibatalkan";
            badgeClass = "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700";
            description = `${empName} membatalkan permohonan ${leaveType}${daysStr ? ` (${daysStr})` : ""}.`;
        } else {
            badgeLabel = "Menunggu";
            badgeClass = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900";
            description = `${empName} mengajukan permohonan ${leaveType}${daysStr ? ` selama ${daysStr}` : ""}${periodStr ? ` (${periodStr})` : ""} — Menunggu persetujuan.`;
        }

        if (descReason) {
            description += ` Keterangan: "${descReason}"`;
        }

        return {
            title,
            badgeLabel,
            badgeClass,
            description,
            iconType: "leave" as const,
        };
    }

    // Attendance Activity
    const rawStatus = (act.status || att?.status || "").trim();
    const isPresent = rawStatus.toLowerCase() === "present" || rawStatus.toLowerCase() === "hadir";
    const isAbsent = rawStatus.toLowerCase() === "absent" || rawStatus.toLowerCase() === "alpha" || rawStatus.toLowerCase() === "tidak hadir";
    const isOnLeave = rawStatus.toLowerCase() === "on leave" || rawStatus.toLowerCase() === "cuti";
    const isHalfDay = rawStatus.toLowerCase() === "half day";

    const inTime = formatLogTime(inLog?.time || att?.in_time || act.in_time);
    const outTime = formatLogTime(outLog?.time || att?.out_time || act.out_time);

    const wa = (
        inLog?.work_arrangement ||
        outLog?.work_arrangement ||
        att?.custom_attendance_type ||
        att?.work_arrangement ||
        att?.attendance_type ||
        act.work_arrangement ||
        ""
    ).toString().toUpperCase();

    const arrangementLabel = wa.includes("HOME") || wa === "WFH"
        ? "WFH"
        : wa.includes("ANYWHERE") || wa === "WFA"
            ? "WFA"
            : "WFO";

    const locationName = inLog?.location_name || att?.location_name || inLog?.custom_location || att?.location || "";

    let title = `Presensi Kehadiran (${arrangementLabel})`;
    let badgeLabel = "Hadir";
    let badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
    let description = "";
    let iconType: "in" | "out" | "in-out" | "absent" | "default" = "default";

    if (act.subType === "out") {
        title = `Presensi Check-Out (${arrangementLabel})`;
        badgeLabel = "Check Out";
        badgeClass = "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900";
        description = `${empName} melakukan check-out pukul ${outTime || "-"} (${arrangementLabel})${locationName ? ` di ${locationName}` : ""}.`;
        iconType = "out";
    } else if (act.subType === "in") {
        title = `Presensi Check-In (${arrangementLabel})`;
        badgeLabel = "Check In";
        badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
        description = `${empName} melakukan check-in pukul ${inTime || "-"} (${arrangementLabel})${locationName ? ` di ${locationName}` : ""}.`;
        iconType = "in";
    } else if (isAbsent) {
        title = "Ketidakhadiran";
        badgeLabel = "Tidak Hadir";
        badgeClass = "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900";
        description = `${empName} tercatat tidak hadir kerja (Alpha / Tanpa Keterangan).`;
        iconType = "absent";
    } else if (isOnLeave) {
        title = "Cuti Kerja";
        badgeLabel = "Sedang Cuti";
        badgeClass = "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900";
        description = `${empName} tercatat tidak hadir karena sedang menjalani cuti.`;
        iconType = "leave" as any;
    } else if (inTime && outTime) {
        badgeLabel = "Check In & Out";
        badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
        description = `${empName} melakukan check-in pukul ${inTime} dan check-out pukul ${outTime} (${arrangementLabel})${locationName ? ` di ${locationName}` : ""}.`;
        iconType = "in-out";
    } else if (inTime && !outTime) {
        badgeLabel = "Check In";
        badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
        description = `${empName} melakukan check-in pukul ${inTime} (${arrangementLabel})${locationName ? ` di ${locationName}` : ""}.`;
        iconType = "in";
    } else if (outTime && !inTime) {
        badgeLabel = "Check Out";
        badgeClass = "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900";
        description = `${empName} melakukan check-out pukul ${outTime} (${arrangementLabel})${locationName ? ` di ${locationName}` : ""}.`;
        iconType = "out";
    } else if (isHalfDay) {
        badgeLabel = "Half Day";
        badgeClass = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900";
        description = `${empName} tercatat presensi setengah hari kerja (${arrangementLabel}).`;
        iconType = "in";
    } else {
        badgeLabel = "Hadir";
        badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
        description = `${empName} melakukan presensi kehadiran (${arrangementLabel})${locationName ? ` di ${locationName}` : ""}.`;
        iconType = "in";
    }

    return {
        title,
        badgeLabel,
        badgeClass,
        description,
        iconType,
    };
}

function renderActivityIcon(iconType: string) {
    switch (iconType) {
        case "in-out":
        case "in":
            return (
                <div className="mt-0.5 p-2 rounded-full shrink-0 bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <LogIn className="h-4 w-4" />
                </div>
            );
        case "out":
            return (
                <div className="mt-0.5 p-2 rounded-full shrink-0 bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                    <LogOut className="h-4 w-4" />
                </div>
            );
        case "absent":
            return (
                <div className="mt-0.5 p-2 rounded-full shrink-0 bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                    <AlertCircle className="h-4 w-4" />
                </div>
            );
        case "leave":
            return (
                <div className="mt-0.5 p-2 rounded-full shrink-0 bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
                    <Calendar className="h-4 w-4" />
                </div>
            );
        default:
            return (
                <div className="mt-0.5 p-2 rounded-full shrink-0 bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <Clock className="h-4 w-4" />
                </div>
            );
    }
}

// ─── Read-only field ────────────────────────────────────────────────
function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
    return (
        <div className="space-y-2">
            <Label className="text-zinc-700 dark:text-zinc-400">{label}</Label>
            <Input readOnly value={value || ""} className="bg-white dark:bg-zinc-900/50 text-zinc-900 dark:text-zinc-50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-0" />
        </div>
    );
}

function ReadOnlyTextarea({ label, value }: { label: string; value?: string | null }) {
    return (
        <div className="space-y-2">
            <Label className="text-zinc-700 dark:text-zinc-400">{label}</Label>
            <Textarea
                readOnly
                rows={3}
                value={value || ""}
                className="bg-white dark:bg-zinc-900/50 text-zinc-900 dark:text-zinc-50 border-zinc-200 dark:border-zinc-800 focus-visible:ring-0 resize-none"
            />
        </div>
    );
}

// ─── Main component ─────────────────────────────────────────────────
export default function Employee360({ employeeId }: { employeeId: string }) {
    const router = useRouter();

    const [selectedMonth, setSelectedMonth] = useState<string>(String(new Date().getMonth() + 1));
    const [selectedYear, setSelectedYear] = useState<string>(String(new Date().getFullYear()));
    const [leaveYear, setLeaveYear] = useState<string>(String(new Date().getFullYear()));

    // Fetch employee detail via dedicated get_detail endpoint
    const { data: detail, isLoading, isError } = useQuery<EmployeeDetail | null>({
        queryKey: ["employee-detail", employeeId],
        queryFn: () => fetchEmployeeDetail(employeeId),
    });

    // Fetch audit trail for this employee
    const { data: auditTrail = [] } = useQuery<AuditTrailEntry[]>({
        queryKey: ["audit-trail", employeeId],
        queryFn: () => fetchAuditTrail({ employee_id: employeeId, limit: 30 }),
        enabled: !!employeeId,
    });

    const employee = detail?.employee;
    const leaveBalance = detail?.leave_balance || [];
    const recentActivity = detail?.recent_activity || [];

    // Leave Applications list for selected year
    const { data: leaveAppsData } = useQuery({
        queryKey: ["employee-leave-applications", employeeId, leaveYear],
        queryFn: () => fetchLeaveApplications({ employee: employeeId, pageSize: 100 }),
        enabled: !!employeeId,
    });

    const [leaveSortField, setLeaveSortField] = useState<"posting_date" | "from_date" | "leave_type" | "status">("posting_date");
    const [leaveSortOrder, setLeaveSortOrder] = useState<"asc" | "desc">("desc");

    const toggleLeaveSort = (field: "posting_date" | "from_date" | "leave_type" | "status") => {
        if (leaveSortField === field) {
            setLeaveSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
        } else {
            setLeaveSortField(field);
            setLeaveSortOrder("desc");
        }
    };

    const employeeLeaveList = useMemo(() => {
        if (!leaveAppsData?.data) return [];
        const filtered = leaveAppsData.data.filter((app: any) => {
            const empMatch = !employeeId || app.employee === employeeId;
            const yearMatch = !leaveYear || (app.from_date && app.from_date.startsWith(leaveYear)) || (app.to_date && app.to_date.startsWith(leaveYear));
            return empMatch && yearMatch;
        });

        return filtered.sort((a: any, b: any) => {
            let valA = "";
            let valB = "";

            if (leaveSortField === "posting_date") {
                valA = a.posting_date || (a.creation ? a.creation.split(" ")[0] : "") || a.from_date || "";
                valB = b.posting_date || (b.creation ? b.creation.split(" ")[0] : "") || b.from_date || "";
            } else if (leaveSortField === "from_date") {
                valA = a.from_date || "";
                valB = b.from_date || "";
            } else if (leaveSortField === "leave_type") {
                valA = a.leave_type || "";
                valB = b.leave_type || "";
            } else if (leaveSortField === "status") {
                valA = a.status || "";
                valB = b.status || "";
            }

            const cmp = valA.localeCompare(valB);
            if (cmp !== 0) {
                return leaveSortOrder === "asc" ? cmp : -cmp;
            }
            const dateA = a.from_date || "";
            const dateB = b.from_date || "";
            return dateB.localeCompare(dateA);
        });
    }, [leaveAppsData, employeeId, leaveYear, leaveSortField, leaveSortOrder]);

    // Leave Balance for selected year
    const { data: dynamicLeaveBalance } = useQuery({
        queryKey: ["employee-leave-balance", employeeId, leaveYear],
        queryFn: () => fetchLeaveBalance(employeeId, `${leaveYear}-12-31`),
        enabled: !!employeeId,
    });

    // Leave Allocations for this employee
    const { data: employeeAllocationsRes } = useQuery({
        queryKey: ["employee-allocations", employeeId],
        queryFn: () => fetchLeaveAllocations({ employee_id: employeeId, limit: 100 }),
        enabled: !!employeeId,
    });

    const { data: leaveTypes } = useQuery({
        queryKey: ["leave-types"],
        queryFn: () => fetchLeaveTypes(),
        staleTime: 10 * 60 * 1000,
    });

    const isUnpaidLeave = (type?: string | null) => {
        if (!type) return false;
        const lower = type.trim().toLowerCase();
        if (
            lower === "cuti tanpa gaji" ||
            lower === "leave without pay" ||
            lower.includes("tanpa gaji") ||
            lower.includes("without pay") ||
            lower === "lwp"
        ) {
            return true;
        }
        const matched = leaveTypes?.find(
            (lt: any) => (lt.name || "").toLowerCase() === lower || (lt.leave_type_name || "").toLowerCase() === lower
        );
        return Boolean(matched?.is_lwp);
    };

    // Dynamic leave balance cards calculated strictly from assigned allocations & balances
    const activeLeaveBalance = useMemo(() => {
        const allocations = employeeAllocationsRes?.data || [];
        // Filter allocations that cover the selected leaveYear or have no year restriction
        const yearAllocations = allocations.filter((a: any) => {
            if (!a) return false;
            const type = a.leave_type;
            if (isUnpaidLeave(type)) return false;
            const emp = a.employee || a.employee_id;
            if (emp && emp !== employeeId) return false;
            const fromYear = a.from_date ? a.from_date.slice(0, 4) : "";
            const toYear = a.to_date ? a.to_date.slice(0, 4) : "";
            if (!fromYear && !toYear) return true;
            if (fromYear === leaveYear || toYear === leaveYear) return true;
            if (fromYear && toYear && Number(fromYear) <= Number(leaveYear) && Number(toYear) >= Number(leaveYear)) return true;
            return false;
        });

        const allocatedMap = new Map<string, { allocated: number; used?: number; balance?: number }>();
        for (const a of yearAllocations) {
            const type = a.leave_type;
            if (!type || isUnpaidLeave(type)) continue;
            const days = Number(a.new_leaves_allocated ?? a.total_leaves_allocated) || 0;
            const prev = allocatedMap.get(type) || { allocated: 0 };
            allocatedMap.set(type, {
                ...prev,
                allocated: prev.allocated + days
            });
        }

        // Merge with dynamicLeaveBalance.balances if available
        const serverBalances = dynamicLeaveBalance?.balances || [];
        for (const b of serverBalances) {
            if (!b.leave_type || isUnpaidLeave(b.leave_type)) continue;
            const existing = allocatedMap.get(b.leave_type);
            if (existing) {
                allocatedMap.set(b.leave_type, {
                    allocated: existing.allocated > 0 ? existing.allocated : (b.allocated ?? 0),
                    used: typeof b.used === "number" ? b.used : existing.used,
                    balance: typeof b.balance === "number" ? b.balance : existing.balance,
                });
            } else {
                allocatedMap.set(b.leave_type, {
                    allocated: b.allocated ?? 0,
                    used: b.used ?? 0,
                    balance: b.balance ?? (Math.max(0, (b.allocated ?? 0) - (b.used ?? 0))),
                });
            }
        }

        // Include any leave types from applications made in this year (exclude unpaid leave)
        for (const app of employeeLeaveList) {
            const type = app.leave_type;
            if (type && !isUnpaidLeave(type) && !allocatedMap.has(type)) {
                allocatedMap.set(type, {
                    allocated: 0,
                    used: 0,
                    balance: 0,
                });
            }
        }

        // Check detail.leave_balance (exclude unpaid leave)
        if (leaveBalance.length > 0) {
            for (const b of leaveBalance) {
                if (b.leave_type && !isUnpaidLeave(b.leave_type) && !allocatedMap.has(b.leave_type)) {
                    allocatedMap.set(b.leave_type, {
                        allocated: b.allocated ?? 0,
                        used: b.used ?? 0,
                        balance: b.balance ?? (Math.max(0, (b.allocated ?? 0) - (b.used ?? 0))),
                    });
                }
            }
        }

        const result: Array<{
            leave_type: string;
            allocated: number;
            used: number;
            approvedDays: number;
            pendingDays: number;
            balance: number;
        }> = [];

        for (const [leaveType, data] of allocatedMap.entries()) {
            if (isUnpaidLeave(leaveType)) continue;
            const allocated = data.allocated || 0;

            const relevantApps = employeeLeaveList.filter(
                (app: any) => (app.leave_type || "").toLowerCase() === leaveType.toLowerCase()
            );

            const approvedDays = relevantApps
                .filter((app: any) => app.status?.toLowerCase() === "approved" || app.status?.toLowerCase() === "disetujui")
                .reduce((sum: number, app: any) => sum + (Number(app.total_leave_days) || 1), 0);

            const pendingDays = relevantApps
                .filter((app: any) => !app.status || app.status?.toLowerCase() === "open" || app.status?.toLowerCase() === "menunggu" || app.status?.toLowerCase() === "pending")
                .reduce((sum: number, app: any) => sum + (Number(app.total_leave_days) || 1), 0);

            // Point 13: status menunggu masuk ke digunakan
            const used = (typeof data.used === "number" && data.used > 0) ? data.used : (approvedDays + pendingDays);
            const balance = typeof data.balance === "number" ? Math.max(0, data.balance - pendingDays) : Math.max(0, allocated - used);

            result.push({
                leave_type: leaveType,
                allocated,
                used,
                approvedDays,
                pendingDays,
                balance
            });
        }

        return result.filter((item) => !isUnpaidLeave(item.leave_type));
    }, [employeeAllocationsRes, dynamicLeaveBalance, leaveYear, leaveBalance, employeeLeaveList, employeeId, leaveTypes]);

    // Recent Checkins for Activity details
    const { data: employeeCheckins = [] } = useQuery({
        queryKey: ["employee-checkins-recent", employeeId],
        queryFn: () => fetchEmployeeCheckins({ employee: employeeId }),
        enabled: !!employeeId,
    });

    const todayStr = useMemo(() => {
        const d = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }, []);

    // Recent Attendance for Activity details (strictly up to today to prevent future approved leaves from appearing as recent attendance)
    const { data: recentAttendances = [] } = useQuery({
        queryKey: ["employee-recent-attendances", employeeId, todayStr],
        queryFn: () => fetchAttendance({ employee_id: employeeId, to_date: todayStr, limit: 30 }),
        enabled: !!employeeId,
    });

    const annualLeave = useMemo(() => {
        const annual = activeLeaveBalance.find(b => b.leave_type.toLowerCase().includes("tahunan") || b.leave_type.toLowerCase().includes("annual"));
        return annual || activeLeaveBalance[0] || null;
    }, [activeLeaveBalance]);

    const leaveUsagePercentage = useMemo(() => {
        if (!annualLeave || !annualLeave.allocated) return 0;
        return Math.min(100, Math.round((annualLeave.used / annualLeave.allocated) * 100));
    }, [annualLeave]);

    const latestLeaveApp = useMemo(() => {
        if (!employeeLeaveList || employeeLeaveList.length === 0) return null;
        return employeeLeaveList[0];
    }, [employeeLeaveList]);

    // --- Frontend Calculated Attendance Summary ---
    const firstDay = useMemo(() => {
        const y = Number(selectedYear);
        const m = String(selectedMonth).padStart(2, "0");
        return `${y}-${m}-01`;
    }, [selectedMonth, selectedYear]);

    const lastDay = useMemo(() => {
        const y = Number(selectedYear);
        const m = Number(selectedMonth);
        const lastDate = new Date(y, m, 0).getDate();
        return `${y}-${String(m).padStart(2, "0")}-${String(lastDate).padStart(2, "0")}`;
    }, [selectedMonth, selectedYear]);

    const isCurrentMonth = useMemo(() => {
        return todayStr >= firstDay && todayStr <= lastDay;
    }, [todayStr, firstDay, lastDay]);

    const { data: attendanceList } = useQuery({
        queryKey: ["employee-attendance", employeeId, firstDay, lastDay],
        queryFn: () => fetchAttendance({ employee_id: employeeId, from_date: firstDay, to_date: lastDay, limit: 100 }),
        enabled: !!employeeId,
    });

    const latestAttendanceRecord = useMemo(() => {
        const allRecords = [
            ...(Array.isArray(recentAttendances) ? recentAttendances : []),
            ...(Array.isArray(attendanceList) ? attendanceList : []),
        ];
        if (allRecords.length === 0) return null;

        // Strictly ignore future dates (date > todayStr) and cancelled records
        const pastOrTodayRecords = allRecords
            .filter((r) => {
                const rDate = r.attendance_date || "";
                if (!rDate) return false;
                if (rDate > todayStr) return false;
                if (r.docstatus === 2) return false;
                return true;
            })
            .sort((a, b) => (b.attendance_date || "").localeCompare(a.attendance_date || ""));

        return pastOrTodayRecords[0] || null;
    }, [recentAttendances, attendanceList, todayStr]);

    const sortedAttendanceList = useMemo(() => {
        if (!attendanceList || !Array.isArray(attendanceList)) return [];

        // Point 1: Cuti kedepan yang belum terlewati jangan dimasukkan ke rincian kehadiran
        const filtered = attendanceList.filter((r) => {
            const rDate = r.attendance_date || "";
            if (rDate > todayStr) {
                return false;
            }
            return true;
        });

        // Point 2: Hari berjalan dihitung tapi statusnya belum check in jika belum ada record
        const hasTodayRecord = filtered.some((r) => r.attendance_date === todayStr);
        const dayOfWeek = new Date().getDay();
        const isWeekday = dayOfWeek !== 0 && dayOfWeek !== 6;

        const list = [...filtered];
        if (isCurrentMonth && !hasTodayRecord && isWeekday) {
            list.unshift({
                name: "pending-today",
                employee: employeeId || "",
                attendance_date: todayStr,
                status: "Belum Check In",
                shift: "-",
                attendance_type: "-",
                allocation: "-",
            });
        }

        return list.sort((a, b) => {
            const dateA = a.attendance_date || "";
            const dateB = b.attendance_date || "";
            return dateB.localeCompare(dateA);
        });
    }, [attendanceList, todayStr, isCurrentMonth]);

    const getAttendanceType = (record: any): "WFO" | "WFH" | "WFA" => {
        const raw = (
            record.attendance_type ||
            record.custom_attendance_type ||
            record.work_arrangement ||
            ""
        ).toString().trim().toUpperCase();

        const status = (record.status || "").toString().trim().toUpperCase();

        if (raw === "WFA" || raw.includes("ANYWHERE") || status === "WFA" || status.includes("ANYWHERE")) {
            return "WFA";
        }
        if (raw === "WFH" || raw.includes("HOME") || status === "WORK FROM HOME" || status === "WFH") {
            return "WFH";
        }
        if (raw === "WFO" || raw.includes("OFFICE") || status === "WFO" || status.includes("OFFICE")) {
            return "WFO";
        }

        return "WFO";
    };

    const attendanceSummary = useMemo(() => {
        if (!attendanceList) return null;

        let present = 0, absent = 0;
        let wfo = 0, wfh = 0, wfa = 0;
        let paidLeaveCount = 0, unpaidLeaveCount = 0, pureAbsent = 0;

        for (const r of attendanceList) {
            const rDate = r.attendance_date || "";
            // Point 1 & 2: Hari kedepannya jangan dimasukkan ke statistik
            if (rDate > todayStr) continue;

            const status = (r.status || "").trim().toLowerCase();
            const wa = getAttendanceType(r);
            const isLeave = status === "on leave" || status === "cuti";

            if (status === "present" || status === "work from home" || status === "wfh" || status === "wfa" || status === "hadir" || status === "half day") {
                present++;
                if (wa === "WFO") wfo++;
                else if (wa === "WFH") wfh++;
                else if (wa === "WFA") wfa++;
                else wfo++;
            } else if (isLeave) {
                // Point 4 & 5: Cuti bagian dari hak dianggap hadir, kecuali cuti tanpa gaji masuk tidak hadir
                if (isUnpaidLeave(r.leave_type)) {
                    absent++;
                    unpaidLeaveCount++;
                } else {
                    present++;
                    paidLeaveCount++;
                }
            } else if (status === "absent" || status === "alpha" || status === "tidak hadir") {
                absent++;
                pureAbsent++;
            }
        }

        // Point 2: Hari berjalan dihitung ke record tapi statusnya belum check in
        const hasTodayRecord = attendanceList.some((r) => r.attendance_date === todayStr);
        const dayOfWeek = new Date().getDay();
        const isWeekday = dayOfWeek !== 0 && dayOfWeek !== 6;
        const pendingCheckIn = (isCurrentMonth && !hasTodayRecord && isWeekday) ? 1 : 0;

        const totalWorkingDays = present + absent + pendingCheckIn;
        const rate = totalWorkingDays > 0 ? Math.round((present / totalWorkingDays) * 100) : 0;

        return {
            present,
            wfo,
            wfh,
            wfa,
            absent,
            pureAbsent,
            paidLeaveCount,
            unpaidLeaveCount,
            pendingCheckIn,
            total_recorded: totalWorkingDays,
            rate,
            period: `${formatDate(firstDay)} s/d ${formatDate(lastDay)}`
        };
    }, [attendanceList, firstDay, lastDay, todayStr, isCurrentMonth, leaveTypes]);

    const expandedRecentActivity = useMemo(() => {
        const list: any[] = [];
        for (const act of recentActivity) {
            if (act.type === "attendance") {
                const actDateStr = (act.date || act.creation || "").split("T")[0].split(" ")[0];
                const dayCheckins = (employeeCheckins || []).filter((c: any) => {
                    const cDate = (c.time || c.creation || "").split("T")[0].split(" ")[0];
                    return cDate === actDateStr;
                });
                const inLog = dayCheckins.find((c: any) => c.log_type === "IN");
                const outLog = dayCheckins.find((c: any) => c.log_type === "OUT");
                const att = recentAttendances.find((a: any) => a.name === act.name || a.attendance_date === actDateStr) ||
                    attendanceList?.find((a: any) => a.name === act.name || a.attendance_date === actDateStr);

                const hasIn = Boolean(inLog || att?.in_time || act.in_time);
                const hasOut = Boolean(outLog || att?.out_time || act.out_time);

                if (hasIn && hasOut) {
                    list.push({
                        ...act,
                        subType: "out",
                        creation: outLog?.time || att?.out_time || act.creation,
                        date: act.date,
                    });
                    list.push({
                        ...act,
                        subType: "in",
                        creation: inLog?.time || att?.in_time || act.creation,
                        date: act.date,
                    });
                    continue;
                }
            }
            list.push(act);
        }
        return list;
    }, [recentActivity, employeeCheckins, recentAttendances, attendanceList]);

    if (isLoading) {
        return (
            <div className="w-full space-y-6">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    if (!employee || isError) {
        return (
            <div className="w-full flex flex-col items-center justify-center py-20 text-center gap-4">
                <h2 className="text-2xl font-bold">Karyawan tidak ditemukan</h2>
                <p className="text-muted-foreground">Data karyawan dengan ID {employeeId} tidak ada di sistem.</p>
                <Button onClick={() => router.push("/hrms/employees")}>Kembali ke Daftar Karyawan</Button>
            </div>
        );
    }

    // Display the current first/middle/last name when available.
    // employee_name remains the fallback for older records/API responses.
    const fullName =
        [employee.first_name, employee.middle_name, employee.last_name]
            .filter((value): value is string => Boolean(value?.trim()))
            .join(" ")
            .trim() ||
        employee.employee_name ||
        "-";

    const initials = fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <div className="w-full space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => router.push("/hrms/employees")}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight uppercase">Detail Karyawan</h1>
                        <p className="text-sm text-muted-foreground">Detail informasi komprehensif karyawan</p>
                    </div>
                </div>
                <Button className="gap-2" variant="outline" onClick={() => router.push(`/hrms/employees/edit/${employeeId}`)}>
                    <Pencil className="h-4 w-4" />
                    Edit Karyawan
                </Button>
            </div>

            {/* Header Profile Card */}
            <Card className="sticky top-0 z-30 border border-zinc-200 dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-950">
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                        <Avatar className="h-24 w-24 border-4 border-background shadow-sm">
                            <AvatarFallback className="text-3xl font-bold bg-primary/10 text-primary">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-3xl font-bold">{fullName}</h2>
                                    <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                                        <Briefcase className="h-4 w-4" />
                                        <span>{employee.designation || "Posisi tidak diatur"}</span>
                                        <span>•</span>
                                        <Building className="h-4 w-4" />
                                        <span>{employee.department || "Departemen tidak diatur"}</span>
                                    </div>
                                </div>
                                <Badge
                                    variant="outline"
                                    className={`px-3 py-1 ${employee.status === "Active"
                                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-200"
                                        : "bg-red-500/10 text-red-600 border-red-200"
                                        }`}
                                >
                                    {employee.status === "Active" ? "Aktif" : employee.status}
                                </Badge>
                            </div>
                            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm mt-4">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <User className="h-4 w-4" />
                                    <span>ID: {employee.name}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Calendar className="h-4 w-4" />
                                    <span>Tanggal Gabung: {formatDate(employee.date_of_joining)}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Phone className="h-4 w-4" />
                                    <span>{employee.cell_number || "-"}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Mail className="h-4 w-4" />
                                    <span>{employee.company_email || employee.personal_email || "-"}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Tabs Content */}
            <Tabs defaultValue="overview" className="w-full flex flex-col md:flex-row gap-8">
                {/* Vertical Sidebar Menu */}
                <div className="w-full md:w-64 shrink-0">
                    <div className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 shadow-sm sticky top-[190px]">
                        <TabsList className="flex flex-col w-full h-auto bg-transparent items-start justify-start p-0 space-y-1">
                            <TabsTrigger value="summary" className="w-full justify-start text-left rounded-lg px-4 py-2.5 font-medium transition-colors text-zinc-700 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white data-[state=active]:bg-red-50 data-[state=active]:text-[#CD4849] data-[state=active]:shadow-none border-none">Ringkasan</TabsTrigger>
                            <TabsTrigger value="overview" className="w-full justify-start text-left rounded-lg px-4 py-2.5 font-medium transition-colors text-zinc-700 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white data-[state=active]:bg-red-50 data-[state=active]:text-[#CD4849] data-[state=active]:shadow-none border-none">Detail Karyawan</TabsTrigger>
                            <TabsTrigger value="attendance" className="w-full justify-start text-left rounded-lg px-4 py-2.5 font-medium transition-colors text-zinc-700 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white data-[state=active]:bg-red-50 data-[state=active]:text-[#CD4849] data-[state=active]:shadow-none border-none">Kehadiran</TabsTrigger>
                            <TabsTrigger value="leave" className="w-full justify-start text-left rounded-lg px-4 py-2.5 font-medium transition-colors text-zinc-700 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white data-[state=active]:bg-red-50 data-[state=active]:text-[#CD4849] data-[state=active]:shadow-none border-none">Cuti</TabsTrigger>
                            <TabsTrigger value="activity" className="w-full justify-start text-left rounded-lg px-4 py-2.5 font-medium transition-colors text-zinc-700 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white data-[state=active]:bg-red-50 data-[state=active]:text-[#CD4849] data-[state=active]:shadow-none border-none">Aktivitas</TabsTrigger>
                        </TabsList>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 min-w-0">
                    {/* ═══ EMPLOYEE SUMMARY TAB ═══ */}
                    <TabsContent value="summary" className="mt-0 space-y-6">
                        <div className="mt-2">
                            <h2 className="text-xl font-bold tracking-tight">Ringkasan Karyawan</h2>
                            <p className="text-sm text-muted-foreground mt-1">Ikhtisar komprehensif presensi, kuota cuti, dan penempatan organisasi.</p>
                        </div>

                        {/* Quick Stat Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <Card className="p-4 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-muted-foreground">Kehadiran Bulan Ini</span>
                                    <Clock className="h-4 w-4 text-emerald-500" />
                                </div>
                                <p className="text-2xl font-bold mt-2 text-zinc-900 dark:text-zinc-50">
                                    {attendanceSummary ? `${attendanceSummary.rate}%` : "-"}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {attendanceSummary ? `${attendanceSummary.present} hadir dari ${attendanceSummary.total_recorded} hari` : "Belum ada catatan"}
                                </p>
                            </Card>

                            <Card className="p-4 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-muted-foreground">Sisa Cuti Tahunan</span>
                                    <Calendar className="h-4 w-4 text-blue-500" />
                                </div>
                                <p className="text-2xl font-bold mt-2 text-zinc-900 dark:text-zinc-50">
                                    {(() => {
                                        const annual = activeLeaveBalance.find(b => b.leave_type.toLowerCase().includes("tahunan") || b.leave_type.toLowerCase().includes("annual"));
                                        return annual ? `${annual.balance} hari` : `${activeLeaveBalance[0]?.balance ?? 0} hari`;
                                    })()}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Tahun {leaveYear}
                                </p>
                            </Card>

                            <Card className="p-4 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-muted-foreground">Status Kepegawaian</span>
                                    <UserCheck className="h-4 w-4 text-violet-500" />
                                </div>
                                <p className="text-2xl font-bold mt-2 text-zinc-900 dark:text-zinc-50">
                                    {employee.employment_type || "Tetap"}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {employee.department || "-"}
                                </p>
                            </Card>

                            <Card className="p-4 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-muted-foreground">Masa Kerja</span>
                                    <CalendarDays className="h-4 w-4 text-amber-500" />
                                </div>
                                <p className="text-xl font-bold mt-2 text-zinc-900 dark:text-zinc-50">
                                    {(() => {
                                        if (!employee.date_of_joining) return "-";
                                        const join = new Date(employee.date_of_joining);
                                        const now = new Date();
                                        const diffMonths = (now.getFullYear() - join.getFullYear()) * 12 + (now.getMonth() - join.getMonth());
                                        const yrs = Math.floor(diffMonths / 12);
                                        const mos = diffMonths % 12;
                                        if (yrs > 0) return `${yrs} thn ${mos} bln`;
                                        return `${Math.max(0, mos)} bulan`;
                                    })()}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Bergabung: {formatDate(employee.date_of_joining)}
                                </p>
                            </Card>
                        </div>

                        {/* ═══ KARTU RINGKASAN EKSEKUTIF KARYAWAN ═══ */}
                        <Card className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm overflow-hidden">
                            <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-3.5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <ClipboardList className="h-5 w-5 text-[#CD4849]" />
                                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Ringkasan Karyawan</h3>
                                </div>
                                <Badge variant="outline" className="text-xs bg-white dark:bg-zinc-900">
                                    {employee.designation || "Karyawan"} · {employee.department || "-"}
                                </Badge>
                            </div>

                            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Kolom 1: Ringkasan Kehadiran */}
                                <div className="space-y-4 rounded-xl p-4 bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5 text-emerald-500" />
                                            Presensi & Kehadiran
                                        </span>
                                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-semibold">
                                            {attendanceSummary ? `${attendanceSummary.rate}% Hadir` : "-"}
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Total Hari Kerja:</span>
                                            <span className="font-medium text-foreground">{attendanceSummary?.total_recorded ?? 0} hari</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Hadir:</span>
                                            <span className="font-medium text-foreground">
                                                {attendanceSummary?.present ?? 0} hari
                                                {attendanceSummary && (attendanceSummary.wfo > 0 || attendanceSummary.wfh > 0) ? (
                                                    <span className="text-muted-foreground text-[11px]"> ({attendanceSummary.wfo} WFO · {attendanceSummary.wfh} WFH)</span>
                                                ) : null}
                                            </span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Cuti / Izin:</span>
                                            <span className="font-medium text-foreground">{attendanceSummary?.paidLeaveCount ?? 0} hari</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Tanpa Keterangan:</span>
                                            <span className="font-medium text-red-600 dark:text-red-400">{attendanceSummary?.pureAbsent ?? 0} hari</span>
                                        </div>
                                        <div className="flex justify-between pt-1">
                                            <span className="text-muted-foreground">Presensi Terakhir:</span>
                                            <span className="font-medium text-foreground text-right">
                                                {latestAttendanceRecord ? (
                                                    <span>{formatDate(latestAttendanceRecord.attendance_date)} <span className="text-muted-foreground">({latestAttendanceRecord.in_time ? latestAttendanceRecord.in_time.slice(0, 5) : latestAttendanceRecord.status})</span></span>
                                                ) : "-"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Kolom 2: Ringkasan Cuti */}
                                <div className="space-y-4 rounded-xl p-4 bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                            <Calendar className="h-3.5 w-3.5 text-blue-500" />
                                            Hak & Kuota Cuti
                                        </span>
                                        <Badge variant="outline" className="text-[11px] font-semibold border-blue-200 text-blue-600 dark:border-blue-900 dark:text-blue-400">
                                            Tahun {leaveYear}
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Total Kuota Hak Cuti:</span>
                                            <span className="font-medium text-foreground">{annualLeave?.allocated ?? 0} hari</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Cuti Terpakai:</span>
                                            <span className="font-medium text-amber-600 dark:text-amber-400">{annualLeave?.used ?? 0} hari</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Sisa Saldo Cuti Aktif:</span>
                                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">{annualLeave?.balance ?? 0} hari</span>
                                        </div>
                                        <div className="pt-1">
                                            <div className="flex justify-between text-muted-foreground mb-1">
                                                <span>Rasio Pemakaian Cuti:</span>
                                                <span className="font-medium text-foreground">{leaveUsagePercentage}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full bg-blue-500 transition-all duration-300" 
                                                    style={{ width: `${Math.min(100, leaveUsagePercentage)}%` }} 
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-between pt-1">
                                            <span className="text-muted-foreground">Pengajuan Terakhir:</span>
                                            <span className="font-medium text-foreground text-right truncate max-w-[150px]" title={latestLeaveApp ? `${latestLeaveApp.leave_type} (${latestLeaveApp.status})` : ""}>
                                                {latestLeaveApp ? (
                                                    <span>{latestLeaveApp.leave_type} <Badge variant="outline" className="text-[10px] py-0 px-1 ml-1">{latestLeaveApp.status}</Badge></span>
                                                ) : "Belum ada"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Kolom 3: Status Karir & Atasan */}
                                <div className="space-y-4 rounded-xl p-4 bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                            <UserCheck className="h-3.5 w-3.5 text-violet-500" />
                                            Penempatan & Organisasi
                                        </span>
                                        <Badge className="bg-violet-100 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300 text-[11px] font-semibold">
                                            {employee.status || "Aktif"}
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Jabatan:</span>
                                            <span className="font-medium text-foreground text-right">{employee.designation || "-"}</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Departemen:</span>
                                            <span className="font-medium text-foreground text-right">{employee.department || "-"}</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Cabang:</span>
                                            <span className="font-medium text-foreground text-right">{employee.branch || "-"}</span>
                                        </div>
                                        <div className="flex justify-between py-1 border-b border-zinc-200/50 dark:border-zinc-800/50">
                                            <span className="text-muted-foreground">Atasan Langsung:</span>
                                            <span className="font-medium text-foreground text-right">{employee.reports_to || "-"}</span>
                                        </div>
                                        <div className="flex justify-between pt-1">
                                            <span className="text-muted-foreground">Penyetuju Cuti:</span>
                                            <span className="font-medium text-foreground text-right">{employee.leave_approver || employee.reports_to || "-"}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </TabsContent>

                    {/* ═══ EMPLOYEE DETAILS TAB (Complete ERPNext data) ═══ */}
                    <TabsContent value="overview" className="mt-0 space-y-6">
                        <div className="mt-2">
                            <h2 className="text-xl font-bold tracking-tight">Detail Karyawan</h2>
                            <p className="text-sm text-muted-foreground mt-1">Informasi personal, profesional, dan detail lengkap karyawan dari ERPNext.</p>
                        </div>


                        <div className="space-y-8">
                            {/* Personal Information */}
                            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Informasi Pribadi</h3>
                                </div>
                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <ReadOnlyField label="Sapaan" value={employee.salutation} />
                                    <ReadOnlyField label="Nama Depan" value={employee.first_name} />
                                    <ReadOnlyField label="Nama Tengah" value={employee.middle_name} />
                                    <ReadOnlyField label="Nama Belakang" value={employee.last_name} />
                                    <ReadOnlyField label="Jenis Kelamin" value={employee.gender === "Male" ? "Laki-laki" : employee.gender === "Female" ? "Perempuan" : employee.gender} />
                                    <ReadOnlyField label="Tanggal Lahir" value={formatDate(employee.date_of_birth)} />
                                    <ReadOnlyField label="Golongan Darah" value={employee.blood_group} />
                                    <ReadOnlyField label="Status Pernikahan" value={employee.marital_status} />
                                    <ReadOnlyField label="Nomor HP" value={employee.cell_number} />
                                    <ReadOnlyField label="Email Pribadi" value={employee.personal_email} />
                                    <ReadOnlyTextarea label="Alamat Saat Ini" value={employee.current_address} />
                                    <ReadOnlyTextarea label="Alamat Tetap" value={employee.permanent_address} />
                                </div>
                            </div>

                            {/* Employment Information */}
                            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Informasi Kepegawaian</h3>
                                </div>
                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <ReadOnlyField label="ID Karyawan" value={employee.name} />
                                    <ReadOnlyField label="Email Kantor" value={employee.company_email || employee.prefered_email} />
                                    <ReadOnlyField label="Tanggal Gabung" value={formatDate(employee.date_of_joining)} />
                                    <ReadOnlyField label="Status Karyawan" value={employee.status} />
                                    <ReadOnlyField label="Tipe Karyawan" value={employee.employment_type} />
                                    <ReadOnlyField label="Golongan" value={employee.grade} />
                                </div>
                            </div>

                            {/* Organization */}
                            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Organisasi</h3>
                                </div>
                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <ReadOnlyField label="Perusahaan" value={employee.company} />
                                    <ReadOnlyField label="Cabang" value={employee.branch} />
                                    <ReadOnlyField label="Departemen" value={employee.department} />
                                    <ReadOnlyField label="Jabatan" value={employee.designation} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {/* Manager */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Atasan</h3>
                                    </div>
                                    <div className="p-6 space-y-6">
                                        <ReadOnlyField label="Atasan Langsung" value={employee.reports_to} />
                                        <ReadOnlyField label="Penyetuju Cuti" value={employee.leave_approver} />
                                    </div>
                                </div>

                                {/* Identitas Sistem */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Identitas Sistem</h3>
                                    </div>
                                    <div className="p-6">
                                        <ReadOnlyField label="User ID Sistem" value={employee.user_id} />
                                    </div>
                                </div>
                            </div>

                            {/* Emergency Contact */}
                            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Kontak Darurat</h3>
                                </div>
                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <ReadOnlyField label="Nama Kontak Darurat" value={employee.person_to_be_contacted} />
                                    <ReadOnlyField label="No. Telepon Darurat" value={employee.emergency_phone_number} />
                                    <ReadOnlyField label="Hubungan" value={employee.relation} />
                                </div>
                            </div>

                            {/* Bank Information */}
                            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Informasi Bank</h3>
                                </div>
                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <ReadOnlyField label="Nama Bank" value={employee.bank_name} />
                                    <ReadOnlyField label="Nomor Rekening" value={employee.bank_ac_no} />
                                </div>
                            </div>
                        </div>
                    </TabsContent>

                    {/* ═══ ATTENDANCE TAB ═══ */}
                    <TabsContent value="attendance" className="mt-0">
                        <div className="mb-6 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold tracking-tight">Kehadiran</h2>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Ringkasan kehadiran{attendanceSummary?.period ? ` (${attendanceSummary.period})` : ""}.
                                </p>
                            </div>
                            <PeriodFilter
                                defaultMonth={selectedMonth}
                                defaultYear={selectedYear}
                                onFilterChange={(m, y) => {
                                    setSelectedMonth(m);
                                    setSelectedYear(y);
                                }}
                            />
                        </div>

                        {attendanceSummary ? (
                            <div className="space-y-6">
                                {/* Summary Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Card className="bg-blue-50 border-none shadow-sm relative overflow-hidden">
                                        <CardContent className="p-4 flex flex-col h-full">
                                            <p className="text-sm font-medium text-blue-800">Total Hari Kerja</p>
                                            <p className="text-3xl font-bold mt-1 text-blue-600">{attendanceSummary.total_recorded}</p>
                                            <div className="mt-auto pt-3 text-xs text-blue-700/80 font-medium">
                                                Hadir: {attendanceSummary.present} · Tidak Hadir: {attendanceSummary.absent} {attendanceSummary.pendingCheckIn > 0 ? `· Belum Check In: ${attendanceSummary.pendingCheckIn}` : ""}
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className="bg-emerald-50 border-none shadow-sm relative overflow-hidden">
                                        <CardContent className="p-4 flex flex-col h-full">
                                            <p className="text-sm font-medium text-emerald-800">Hadir</p>
                                            <p className="text-3xl font-bold mt-1 text-emerald-600">{attendanceSummary.present}</p>
                                            <div className="mt-auto pt-3 text-xs text-emerald-700/80 font-medium">
                                                Presensi: {attendanceSummary.wfo + attendanceSummary.wfh + attendanceSummary.wfa} · Cuti Berbayar: {attendanceSummary.paidLeaveCount}
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className="bg-red-50 border-none shadow-sm relative overflow-hidden">
                                        <CardContent className="p-4 flex flex-col h-full">
                                            <p className="text-sm font-medium text-red-800">Tidak Hadir</p>
                                            <p className="text-3xl font-bold mt-1 text-red-600">{attendanceSummary.absent}</p>
                                            <div className="mt-auto pt-3 text-xs text-red-700/80 font-medium">
                                                Tanpa Keterangan: {attendanceSummary.pureAbsent} · Cuti Tanpa Gaji: {attendanceSummary.unpaidLeaveCount}
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>

                                {/* Attendance Rate with Calculation Rule */}
                                {attendanceSummary.total_recorded > 0 && (() => {
                                    const rate = attendanceSummary.rate;

                                    return (
                                        <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                            <CardContent className="p-6 space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                                                            Tingkat Kehadiran
                                                        </span>
                                                        <p className="text-xs text-muted-foreground mt-0.5">
                                                            Persentase kepatuhan kehadiran terhadap hari kerja efektif periode ini
                                                        </p>
                                                    </div>
                                                    <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                                        {rate}%
                                                    </span>
                                                </div>

                                                <Progress value={rate} className="h-2.5" />

                                                {/* Calculation Rule / Formula Box */}
                                                <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 text-xs space-y-2">
                                                    <div className="flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-300">
                                                        <Info className="h-4 w-4 text-blue-500 shrink-0" />
                                                        <span>Aturan & Rumus Perhitungan:</span>
                                                    </div>
                                                    <div className="pl-6 space-y-1.5 text-zinc-600 dark:text-zinc-400">
                                                        <div className="font-mono text-[11px] bg-white dark:bg-zinc-950 px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-800 inline-block">
                                                            % Kehadiran = [ Total Hadir (Presensi + Cuti Berbayar) ÷ Total Hari Kerja ] × 100%
                                                        </div>
                                                        <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                                                            Penerapan data periode ini: <span className="font-semibold text-zinc-800 dark:text-zinc-200">[ {attendanceSummary.present} Hadir ÷ {attendanceSummary.total_recorded} Total Hari Kerja ] × 100% = {rate}%</span>
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                                                            *Keterangan: Cuti resmi berbayar merupakan hak karyawan dan diperhitungkan sebagai Hadir. Cuti tanpa gaji diperhitungkan sebagai Tidak Hadir. Cuti masa depan yang belum terlewati tidak dihitung ke periode berjalan.
                                                        </p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })()}

                                {/* Breakdown List */}
                                <div className="mt-8 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:!bg-[#111111] border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
                                        <h3 className="font-semibold text-zinc-800 dark:text-zinc-50">Rincian Kehadiran</h3>
                                        <span className="text-xs text-muted-foreground">{sortedAttendanceList?.length || 0} hari kerja</span>
                                    </div>
                                    {sortedAttendanceList && sortedAttendanceList.length > 0 ? (
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-transparent bg-zinc-50/50 dark:bg-zinc-900/30">
                                                        <TableHead className="w-[140px] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Tanggal</TableHead>
                                                        <TableHead className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Shift</TableHead>
                                                        <TableHead className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Status</TableHead>
                                                        <TableHead className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Attendance Type</TableHead>
                                                        <TableHead className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Allocation</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {sortedAttendanceList.map((record, i) => {
                                                        const isPresent = record.status === "Present" || record.status === "Work From Home" || record.status?.toLowerCase() === "hadir" || record.status?.toLowerCase() === "present";
                                                        const isLeave = record.status === "On Leave" || record.status === "Cuti";
                                                        const isPendingToday = record.status === "Belum Check In";
                                                        const isUnpaid = isLeave && isUnpaidLeave(record.leave_type);
                                                        const attType = isPresent ? getAttendanceType(record) : null;
                                                        const allocation = record.allocation || record.custom_allocation || record.location || record.custom_work_location || record.work_location || record.shift_location || record.location_name || record.custom_location || (record.leave_type ? `Cuti: ${record.leave_type}` : null) || "-";

                                                        return (
                                                            <TableRow key={record.name || i} className="border-b border-zinc-100 dark:border-[#242424]/50 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/50 transition-colors">
                                                                <TableCell className="px-6 py-3.5 font-medium text-sm text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                                                                    {formatDate(record.attendance_date)}
                                                                </TableCell>
                                                                <TableCell className="px-6 py-3.5 text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                                                                    {record.shift || "-"}
                                                                </TableCell>
                                                                <TableCell className="px-6 py-3.5 whitespace-nowrap">
                                                                    <Badge variant="outline" className={`text-xs ${
                                                                        isPresent
                                                                            ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                                                            : isLeave
                                                                                ? isUnpaid
                                                                                    ? "bg-red-50 text-red-600 border-red-200"
                                                                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                                                                : isPendingToday
                                                                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                                                                    : "bg-red-50 text-red-600 border-red-200"
                                                                    }`}>
                                                                        {isPresent
                                                                            ? "Hadir"
                                                                            : isLeave
                                                                                ? isUnpaid
                                                                                    ? `Cuti Tanpa Gaji (Tidak Hadir)`
                                                                                    : `Cuti: ${record.leave_type || "Resmi"} (Hadir)`
                                                                                : isPendingToday
                                                                                    ? "Belum Check In"
                                                                                    : "Tidak Hadir"}
                                                                    </Badge>
                                                                </TableCell>
                                                                <TableCell className="px-6 py-3.5 whitespace-nowrap">
                                                                    {attType ? (
                                                                        <Badge variant="secondary" className="text-xs text-zinc-600 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
                                                                            {attType}
                                                                        </Badge>
                                                                    ) : (
                                                                        <span className="text-xs text-zinc-400">-</span>
                                                                    )}
                                                                </TableCell>
                                                                <TableCell className="px-6 py-3.5 text-xs text-zinc-600 dark:text-zinc-300">
                                                                    {allocation}
                                                                </TableCell>
                                                            </TableRow>
                                                        );
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center text-muted-foreground">
                                            <p>Belum ada rincian kehadiran bulan ini.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                                <CardContent className="p-12 text-center text-muted-foreground">
                                    <Clock className="h-12 w-12 mx-auto mb-4 text-zinc-300" />
                                    <p>Belum ada data kehadiran untuk bulan ini.</p>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>

                    {/* ═══ LEAVE TAB ═══ */}
                    <TabsContent value="leave" className="mt-0">
                        <div className="mb-6 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold tracking-tight">Leave Balance</h2>
                                <p className="text-sm text-muted-foreground mt-1">Saldo cuti karyawan periode tahun {leaveYear}.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Periode:</span>
                                <Select value={leaveYear} onValueChange={setLeaveYear}>
                                    <SelectTrigger className="w-[110px] bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 font-medium">
                                        <SelectValue placeholder="Pilih Tahun" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {YEARS.map((y) => (
                                            <SelectItem key={y.value} value={y.value}>
                                                {y.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {activeLeaveBalance.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {activeLeaveBalance.map((lb) => {
                                    const allocated = lb.allocated ?? 0;
                                    const used = lb.used ?? 0;
                                    const balance = lb.balance ?? 0;
                                    const approvedDays = lb.approvedDays ?? 0;
                                    const pendingDays = lb.pendingDays ?? 0;

                                    const approvedPercent = allocated > 0 ? Math.min(100, Math.round((approvedDays / allocated) * 100)) : 0;
                                    const pendingPercent = allocated > 0 ? Math.min(100 - approvedPercent, Math.round((pendingDays / allocated) * 100)) : 0;

                                    return (
                                        <Card key={lb.leave_type} className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                            <CardContent className="p-5">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div>
                                                        <h4 className="font-semibold text-zinc-800 dark:text-zinc-50">{lb.leave_type}</h4>
                                                        <span className="text-xs text-muted-foreground">Total Kuota: {allocated} Hari</span>
                                                    </div>
                                                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                        Sisa: {balance} Hari
                                                    </Badge>
                                                </div>

                                                {/* Multi-segment progress bar */}
                                                <div className="space-y-3 pt-1">
                                                    <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-zinc-100 dark:bg-zinc-800">
                                                        {approvedPercent > 0 && (
                                                            <div
                                                                className="bg-emerald-500 h-full transition-all"
                                                                style={{ width: `${approvedPercent}%` }}
                                                                title={`Disetujui: ${approvedDays} hari (${approvedPercent}%)`}
                                                            />
                                                        )}
                                                        {pendingPercent > 0 && (
                                                            <div
                                                                className="bg-amber-500 h-full transition-all"
                                                                style={{ width: `${pendingPercent}%` }}
                                                                title={`Menunggu: ${pendingDays} hari (${pendingPercent}%)`}
                                                            />
                                                        )}
                                                    </div>

                                                    {/* Legend */}
                                                    <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-zinc-100 dark:border-zinc-800/60 text-zinc-600 dark:text-zinc-400">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                                                            <span className="truncate">Disetujui: <strong className="text-zinc-800 dark:text-zinc-200">{approvedDays}</strong></span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                                                            <span className="truncate">Menunggu: <strong className="text-zinc-800 dark:text-zinc-200">{pendingDays}</strong></span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600 shrink-0" />
                                                            <span className="truncate">Sisa: <strong className="text-zinc-800 dark:text-zinc-200">{balance}</strong></span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })}
                            </div>
                        ) : (
                            <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                                <CardContent className="p-12 text-center text-muted-foreground">
                                    <Calendar className="h-12 w-12 mx-auto mb-4 text-zinc-300" />
                                    <p>Belum ada data alokasi cuti untuk karyawan ini di tahun {leaveYear}.</p>
                                </CardContent>
                            </Card>
                        )}

                        {/* Breakdown List of Leave Applications */}
                        <div className="mt-8 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                            <div className="bg-zinc-50 dark:!bg-[#111111] border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <h3 className="font-semibold text-zinc-800 dark:text-zinc-50">Rincian Cuti</h3>
                                    <span className="text-xs text-muted-foreground">{employeeLeaveList.length} pengajuan ({leaveYear})</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setLeaveSortOrder(prev => prev === "desc" ? "asc" : "desc")}
                                        className="h-8 text-xs gap-1.5 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                    >
                                        <ArrowUpDown className="h-3.5 w-3.5 text-zinc-500" />
                                        <span>Urutan: {leaveSortOrder === "desc" ? "Terbaru (Desc)" : "Terlama (Asc)"}</span>
                                    </Button>
                                </div>
                            </div>
                            {employeeLeaveList.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-transparent bg-zinc-50/50 dark:bg-zinc-900/30">
                                                <TableHead 
                                                    onClick={() => toggleLeaveSort("leave_type")}
                                                    className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer select-none hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Jenis Cuti</span>
                                                        {leaveSortField === "leave_type" && (
                                                            leaveSortOrder === "asc" ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead 
                                                    onClick={() => toggleLeaveSort("posting_date")}
                                                    className="w-[150px] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer select-none hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Tanggal Pengajuan</span>
                                                        {leaveSortField === "posting_date" ? (
                                                            leaveSortOrder === "asc" ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        ) : (
                                                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead 
                                                    onClick={() => toggleLeaveSort("from_date")}
                                                    className="w-[140px] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer select-none hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Tanggal Mulai</span>
                                                        {leaveSortField === "from_date" ? (
                                                            leaveSortOrder === "asc" ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        ) : (
                                                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="w-[140px] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Tanggal Selesai</TableHead>
                                                <TableHead className="w-[120px] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Durasi</TableHead>
                                                <TableHead 
                                                    onClick={() => toggleLeaveSort("status")}
                                                    className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 cursor-pointer select-none hover:text-zinc-900 dark:hover:text-zinc-100"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Status</span>
                                                        {leaveSortField === "status" && (
                                                            leaveSortOrder === "asc" ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Keterangan</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {employeeLeaveList.map((app: any, idx: number) => {
                                                const status = app.status;
                                                const ds = app.docstatus;
                                                const isApproved = status === "Approved" || ds === 1;
                                                const isRejected = status === "Rejected" || status === "Cancelled" || ds === 2;
                                                const submissionDate = app.posting_date || (app.creation ? app.creation.split(" ")[0] : null) || app.from_date;

                                                return (
                                                    <TableRow key={app.name || idx} className="border-b border-zinc-100 dark:border-[#242424]/50 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/50 transition-colors">
                                                        <TableCell className="px-6 py-3.5 font-medium text-sm text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                                                            {app.leave_type}
                                                        </TableCell>
                                                        <TableCell className="px-6 py-3.5 text-xs text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                                                            {formatDate(submissionDate)}
                                                        </TableCell>
                                                        <TableCell className="px-6 py-3.5 text-xs text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                                                            {formatDate(app.from_date)}
                                                        </TableCell>
                                                        <TableCell className="px-6 py-3.5 text-xs text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                                                            {formatDate(app.to_date)}
                                                        </TableCell>
                                                        <TableCell className="px-6 py-3.5 text-xs text-zinc-700 dark:text-zinc-200 whitespace-nowrap">
                                                            {app.total_leave_days || 1} Hari
                                                        </TableCell>
                                                        <TableCell className="px-6 py-3.5 whitespace-nowrap">
                                                            {isApproved ? (
                                                                <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50">
                                                                    Disetujui
                                                                </Badge>
                                                            ) : isRejected ? (
                                                                <Badge variant="destructive">
                                                                    {status === "Cancelled" ? "Dibatalkan" : "Ditolak"}
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">
                                                                    Menunggu
                                                                </Badge>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="px-6 py-3.5 text-xs text-zinc-500 dark:text-zinc-400 max-w-[200px] truncate" title={app.description}>
                                                            {app.description || "-"}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            ) : (
                                <div className="p-8 text-center text-muted-foreground">
                                    <p>Belum ada riwayat pengajuan cuti untuk tahun {leaveYear}.</p>
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    {/* ═══ ACTIVITY TAB ═══ */}
                    <TabsContent value="activity" className="mt-0">
                        <div className="mb-6 mt-2">
                            <h2 className="text-xl font-bold tracking-tight">Activity & Audit Trail</h2>
                            <p className="text-sm text-muted-foreground mt-1">Riwayat aktivitas dan perubahan terkait karyawan.</p>
                        </div>

                        <div className="space-y-8">
                            {/* Recent Activity from get_detail */}
                            {expandedRecentActivity.length > 0 && (
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:!bg-[#111111] border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center gap-2">
                                        <Activity className="h-4 w-4 text-zinc-500 dark:text-[#8f8f8f]" />
                                        <h3 className="font-semibold text-zinc-800 dark:text-zinc-50">Aktivitas Terbaru</h3>
                                    </div>
                                    <div className="divide-y divide-slate-100 dark:divide-[#242424]/50">
                                        {expandedRecentActivity.map((act, i) => {
                                            const actDateStr = (act.date || act.creation || "").split("T")[0].split(" ")[0];

                                            const att = act.type === "attendance"
                                                ? recentAttendances.find((a: any) => a.name === act.name || a.attendance_date === actDateStr) ||
                                                attendanceList?.find((a: any) => a.name === act.name || a.attendance_date === actDateStr)
                                                : null;

                                            const dayCheckins = (employeeCheckins || []).filter((c: any) => {
                                                const cDate = (c.time || c.creation || "").split("T")[0].split(" ")[0];
                                                return cDate === actDateStr;
                                            });

                                            const inLog = dayCheckins.find((c: any) => c.log_type === "IN");
                                            const outLog = dayCheckins.find((c: any) => c.log_type === "OUT");

                                            const leaveApp = act.type === "leave"
                                                ? leaveAppsData?.data?.find((l: any) => l.name === act.name)
                                                : null;

                                            const auditEntry = (auditTrail || []).find((entry: any) =>
                                                entry.document_name === act.name ||
                                                (entry.content && String(entry.content).includes(act.name)) ||
                                                (entry.detail && String(entry.detail).includes(act.name))
                                            );

                                            const meta = getRecentActivityMeta(act, att, inLog, outLog, leaveApp, auditEntry, fullName);

                                            return (
                                                <div key={(act.name || "") + i} className="px-6 py-4 flex items-start gap-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors">
                                                    {renderActivityIcon(meta.iconType)}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                                                                {meta.title}
                                                            </span>
                                                            <Badge variant="outline" className={`text-xs font-medium px-2 py-0.5 ${meta.badgeClass}`}>
                                                                {meta.badgeLabel}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-1 leading-relaxed">
                                                            {meta.description}
                                                        </p>
                                                        <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs text-zinc-400 dark:text-zinc-500 font-mono">
                                                            <span>{act.name}</span>
                                                            <span>•</span>
                                                            <span>{formatDate(act.date)}</span>
                                                        </div>
                                                    </div>
                                                    <span className="text-xs text-zinc-400 shrink-0 font-medium whitespace-nowrap mt-0.5">
                                                        {timeAgo(act.creation)}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Audit Trail */}
                            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                <div className="bg-zinc-50 dark:!bg-[#111111] border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center gap-2">
                                    <History className="h-4 w-4 text-zinc-500 dark:text-[#8f8f8f]" />
                                    <h3 className="font-semibold text-zinc-800 dark:text-zinc-50">Audit Trail</h3>
                                </div>
                                {auditTrail.length > 0 ? (
                                    <div className="divide-y divide-slate-100 dark:divide-[#242424]/50">
                                        {auditTrail.map((entry, i) => {
                                            const actionMeta = getActionMeta(entry.action, entry.content);
                                            const ActionIcon = actionMeta.icon;
                                            const performer = getPerformerName(entry);

                                            return (
                                                <div key={`${entry.document_name}-${i}`} className="px-6 py-4 flex items-start gap-4">
                                                    <div className={`mt-0.5 p-1.5 rounded-full shrink-0 border ${actionMeta.badgeClass}`}>
                                                        <ActionIcon className="h-3.5 w-3.5" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-50 leading-snug">
                                                                {cleanAuditText(entry.title || entry.content)}
                                                            </p>
                                                            {entry.action && (
                                                                <Badge variant="outline" className={`text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0 ${actionMeta.badgeClass}`}>
                                                                    {actionMeta.label}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        {entry.detail && (
                                                            <AuditDetailView detail={entry.detail} />
                                                        )}
                                                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                                            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                                                                {performer}
                                                            </span>
                                                            <span className="text-xs text-zinc-300 dark:text-zinc-700">•</span>
                                                            {entry.document_type && (
                                                                <Badge variant="outline" className="text-xs bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500 dark:text-[#8f8f8f] border-zinc-200 dark:border-zinc-800">
                                                                    {entry.document_type}
                                                                </Badge>
                                                            )}
                                                            {entry.document_name && (
                                                                <span className="text-xs text-zinc-400 font-mono">{entry.document_name}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <span className="text-xs text-zinc-400 shrink-0">{timeAgo(entry.creation)}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="p-12 text-center text-muted-foreground">
                                        <History className="h-12 w-12 mx-auto mb-4 text-zinc-300" />
                                        <p>Belum ada audit trail untuk karyawan ini.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    );
}