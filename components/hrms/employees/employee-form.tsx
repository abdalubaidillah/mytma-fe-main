"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, User, Briefcase, CalendarCheck, Wallet, FileText, Calendar, Clock, Activity, History, CheckCircle2, XCircle, AlertCircle, LogIn, LogOut, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PeriodFilter, YEARS } from "@/components/ui/period-filter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createEmployee, updateEmployeeDetails, updateEmployee, fetchEmployeeDetail, fetchAuditTrail, fetchAttendance, fetchSalutations, fetchMaritalStatuses, fetchEmploymentTypes, fetchDepartments, fetchDesignations, fetchBranches, fetchLeaveBalance, fetchLeaveAllocations, fetchLeaveApplications, fetchEmployeeCheckins, fetchLeaveTypes, type CreateEmployeePayload, type EmployeeDetail, type AuditTrailEntry } from "@/lib/api-hrms";
import { getActionMeta, getPerformerName, AuditDetailView, cleanAuditText } from "@/components/hrms/settings/audit-trail/audit-trail-utils";

type EmployeeFormState = CreateEmployeePayload & {
    marital_status?: string;
    current_address?: string;
    permanent_address?: string;
    employment_type?: string;
    grade?: string;
    company_email?: string;
    relation?: string;
};

function formatDate(d?: string) {
    if (!d) return "-";
    const parts = d.split("T")[0].split(" ")[0].split("-");
    if (parts.length === 3 && parts[0].length === 4) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    try {
        return new Date(d).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    } catch {
        return d;
    }
}

function timeAgo(dateStr?: string): string {
    if (!dateStr) return "-";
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

        const isApproved = status === "Approved" || status === "Disetujui";
        const isRejected = status === "Rejected" || status === "Ditolak";
        const isCancelled = status === "Cancelled" || status === "Dibatalkan";

        // Point 8: Judul pengajuan cuti yang disetujui
        let title = isApproved ? "Pengajuan Cuti Disetujui" : (isRejected ? "Pengajuan Cuti Ditolak" : (isCancelled ? "Pengajuan Cuti Dibatalkan" : `Pengajuan ${leaveType}`));
        let badgeLabel = "Menunggu";
        let badgeClass = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900";
        let description = "";

        const periodStr = fromDate
            ? (toDate && toDate !== fromDate ? `${formatDate(fromDate)} s/d ${formatDate(toDate)}` : formatDate(fromDate))
            : "";
        const daysStr = days ? `${days} hari` : "";

        const fallbackApprover = leaveApp?.leave_approver_name || leaveApp?.approved_by || leaveApp?.leave_approver || act.leave_approver || "";
        const approver = (auditActor && auditActor !== "Sistem") ? auditActor : (fallbackApprover || leaveApp?.modified_by || "");

        if (isApproved) {
            badgeLabel = "Disetujui";
            badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
            const approverText = approver ? ` oleh ${approver}` : "";
            description = `Pengajuan ${leaveType}${daysStr ? ` (${daysStr})` : ""} oleh ${empName} telah disetujui${approverText}${periodStr ? ` untuk periode ${periodStr}` : ""}.`;
        } else if (isRejected) {
            badgeLabel = "Ditolak";
            badgeClass = "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900";
            const approverText = approver ? ` oleh ${approver}` : "";
            description = `Pengajuan ${leaveType}${daysStr ? ` (${daysStr})` : ""} oleh ${empName} ditolak${approverText}.`;
        } else if (isCancelled) {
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

    // Point 10: Dukungan subType in & out, hilangkan teks "masuk kerja", "pulang kerja", dan "Belum check-out"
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

export default function EmployeeForm({ initialData, recentActivity }: { initialData?: any; recentActivity?: any[] }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const isEdit = !!initialData;

    const { data: detailData } = useQuery<EmployeeDetail | null>({
        queryKey: ["employee-detail", initialData?.name],
        queryFn: () => fetchEmployeeDetail(initialData.name),
        enabled: isEdit && !!initialData?.name,
    });

    const { data: auditTrail = [] } = useQuery<AuditTrailEntry[]>({
        queryKey: ["audit-trail", initialData?.name],
        queryFn: () => fetchAuditTrail({ employee_id: initialData.name, limit: 30 }),
        enabled: isEdit && !!initialData?.name,
    });

    const { data: salutations = [] } = useQuery<string[]>({
        queryKey: ["salutations"],
        queryFn: fetchSalutations,
    });

    const { data: maritalStatuses = [] } = useQuery<string[]>({
        queryKey: ["marital-statuses"],
        queryFn: fetchMaritalStatuses,
    });

    const { data: employmentTypes = [] } = useQuery<string[]>({
        queryKey: ["employment-types"],
        queryFn: fetchEmploymentTypes,
    });

    const [selectedMonth, setSelectedMonth] = useState<string>(String(new Date().getMonth() + 1));
    const [selectedYear, setSelectedYear] = useState<string>(String(new Date().getFullYear()));

    const employeeId = initialData?.name;

    const todayStr = useMemo(() => {
        const d = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }, []);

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
        enabled: isEdit && !!employeeId,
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

        // Point 2: Hari berjalan dihitung ke total hari kerja jika weekday tapi belum ada check-in
        const hasTodayRecord = attendanceList.some((r) => r.attendance_date === todayStr);
        const dayOfWeek = new Date().getDay();
        const isWeekday = dayOfWeek !== 0 && dayOfWeek !== 6;
        let pendingTodayCount = 0;
        if (isCurrentMonth && !hasTodayRecord && isWeekday) {
            pendingTodayCount = 1;
        }

        const totalWorkingDays = present + absent + pendingTodayCount;
        const rate = totalWorkingDays > 0 ? Math.round((present / totalWorkingDays) * 100) : 0;

        return {
            present,
            wfo,
            wfh,
            wfa,
            absent,
            paidLeaveCount,
            unpaidLeaveCount,
            pureAbsent,
            pendingTodayCount,
            total_recorded: totalWorkingDays,
            rate,
            period: `${formatDate(firstDay)} s/d ${formatDate(lastDay)}`
        };
    }, [attendanceList, firstDay, lastDay, todayStr, isCurrentMonth, leaveTypes]);

    const leaveBalance = detailData?.leave_balance ?? initialData?.leave_balance ?? [];
    const [leaveYear, setLeaveYear] = useState<string>(String(new Date().getFullYear()));

    // Leave Applications list for selected year
    const { data: leaveAppsData } = useQuery({
        queryKey: ["employee-leave-applications", employeeId, leaveYear],
        queryFn: () => fetchLeaveApplications({ employee: employeeId, pageSize: 100 }),
        enabled: isEdit && !!employeeId,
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
        queryFn: () => fetchLeaveBalance(employeeId!, `${leaveYear}-12-31`),
        enabled: isEdit && !!employeeId,
    });

    // Leave Allocations for this employee
    const { data: employeeAllocationsRes } = useQuery({
        queryKey: ["employee-allocations", employeeId],
        queryFn: () => fetchLeaveAllocations({ employee_id: employeeId, limit: 100 }),
        enabled: isEdit && !!employeeId,
    });

    // Dynamic leave balance cards calculated strictly from assigned allocations & balances
    const activeLeaveBalance = useMemo(() => {
        const allocations = employeeAllocationsRes?.data || [];
        const yearAllocations = allocations.filter((a: any) => {
            if (!a) return false;
            const type = a.leave_type;
            if (isUnpaidLeave(type)) return false;
            if (a.employee && a.employee !== employeeId) return false;
            const fromYear = a.from_date ? a.from_date.slice(0, 4) : "";
            const toYear = a.to_date ? a.to_date.slice(0, 4) : "";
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

        // Include any leave types from applications made in this year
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
        enabled: isEdit && !!employeeId,
    });

    // Recent Attendance for Activity details
    const { data: recentAttendances = [] } = useQuery({
        queryKey: ["employee-recent-attendances", employeeId],
        queryFn: () => fetchAttendance({ employee_id: employeeId, limit: 30 }),
        enabled: isEdit && !!employeeId,
    });

    const resolvedRecentActivity = detailData?.recent_activity ?? recentActivity ?? [];

    const expandedRecentActivity = useMemo(() => {
        const list: any[] = [];
        for (const act of resolvedRecentActivity) {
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
    }, [resolvedRecentActivity, employeeCheckins, recentAttendances, attendanceList]);

    const depsQuery = useQuery({ queryKey: ["departments"], queryFn: () => fetchDepartments() });
    const desigsQuery = useQuery({ queryKey: ["designations"], queryFn: () => fetchDesignations() });
    const branchesQuery = useQuery({ queryKey: ["branches"], queryFn: () => fetchBranches() });

    const initialFormValues = useMemo<EmployeeFormState>(() => ({
        salutation: initialData?.salutation || "",
        first_name: initialData?.first_name || (initialData?.employee_name ? initialData.employee_name.split(" ")[0] : ""),
        middle_name: initialData?.middle_name || "",
        last_name: initialData?.last_name || (initialData?.employee_name ? initialData.employee_name.split(" ").slice(1).join(" ") : ""),
        gender: initialData?.gender || "Male",
        date_of_birth: initialData?.date_of_birth || "",
        date_of_joining: initialData?.date_of_joining || new Date().toISOString().split("T")[0],
        designation: initialData?.designation || "",
        department: initialData?.department || "",
        branch: initialData?.branch || "",
        reports_to: initialData?.reports_to || "",
        leave_approver: initialData?.leave_approver || "",
        company: initialData?.company || "Tech Mayantara Asia (Demo)",
        cell_number: initialData?.cell_number || "",
        personal_email: initialData?.personal_email || "",
        marital_status: initialData?.marital_status || "",
        blood_group: initialData?.blood_group || "",
        current_address: initialData?.current_address || "",
        permanent_address: initialData?.permanent_address || "",
        employment_type: initialData?.employment_type || "",
        grade: initialData?.grade || "",
        company_email: initialData?.company_email || initialData?.prefered_email || "",
        relation: initialData?.relation || "",
        status: initialData?.status || "Active",
        bank_name: initialData?.bank_name || "",
        bank_ac_no: initialData?.bank_ac_no || "",
        ktp_number: initialData?.ktp_number || "",
        npwp_number: initialData?.npwp_number || "",
        user_id: initialData?.user_id || "",
        person_to_be_contacted: initialData?.person_to_be_contacted || "",
        emergency_phone_number: initialData?.emergency_phone_number || "",
    }), [initialData]);

    const [form, setForm] = useState<EmployeeFormState>(initialFormValues);

    const salutationOptions = useMemo(() => {
        const base = salutations.length > 0 ? [...salutations] : ["Mr", "Ms", "Mrs", "Dr", "Prof"];
        if (form.salutation && !base.includes(form.salutation)) {
            base.unshift(form.salutation);
        }
        return base;
    }, [salutations, form.salutation]);

    useEffect(() => {
        setForm(initialFormValues);
    }, [initialFormValues]);

    const isDirty = useMemo(() => {
        if (!isEdit) return true;
        return Object.keys(initialFormValues).some(
            (k) => (form as any)[k] !== (initialFormValues as any)[k]
        );
    }, [form, initialFormValues, isEdit]);

    const departmentOptions = useMemo(() => {
        const list = (depsQuery.data && depsQuery.data.length > 0)
            ? depsQuery.data.map((d: any) => d.name || d.department_name).filter(Boolean)
            : [];
        if (form.department && !list.includes(form.department)) {
            return [form.department, ...list];
        }
        return list;
    }, [depsQuery.data, form.department]);

    const designationOptions = useMemo(() => {
        const list = (desigsQuery.data && desigsQuery.data.length > 0)
            ? desigsQuery.data.map((d: any) => d.name || d.designation_name).filter(Boolean)
            : [];
        if (form.designation && !list.includes(form.designation)) {
            return [form.designation, ...list];
        }
        return list;
    }, [desigsQuery.data, form.designation]);

    const employmentTypeOptions = useMemo(() => {
        const list = (employmentTypes && employmentTypes.length > 0)
            ? employmentTypes
            : ["Full-time", "Part-time", "Contract", "Intern", "Probation"];
        if (form.employment_type && !list.includes(form.employment_type)) {
            return [form.employment_type, ...list];
        }
        return list;
    }, [employmentTypes, form.employment_type]);

    const branchOptions = useMemo(() => {
        const listFromBranches = (branchesQuery.data && branchesQuery.data.length > 0)
            ? branchesQuery.data.map((b: any) => b.branch || b.name || b.branch_name).filter(Boolean)
            : [];

        if (form.branch && !listFromBranches.includes(form.branch)) {
            return [form.branch, ...listFromBranches];
        }
        return listFromBranches;
    }, [branchesQuery.data, form.branch]);

    const mutation = useMutation({
        mutationFn: async (formData: EmployeeFormState) => {
            // Keep first_name + middle_name + last_name as editable fields, but also persist
            // the combined employee_name so Employee 360 can display the latest name.
            const employee_name = [formData.first_name?.trim(), formData.middle_name?.trim(), formData.last_name?.trim()]
                .filter(Boolean)
                .join(" ")
                .trim();

            const payload = {
                ...formData,
                employee_name,
            };

            // Clean empty values so Frappe does not receive unnecessary blanks.
            const cleanPayload = Object.fromEntries(
                Object.entries(payload).filter(([_, v]) => v !== "" && v !== undefined && v !== null)
            ) as CreateEmployeePayload & { employee_name?: string };

            if (isEdit) {
                const detailRes = await updateEmployeeDetails(initialData.name, cleanPayload as CreateEmployeePayload);

                // Also update placement / organizational fields via updateEmployee (web_employee.update)
                try {
                    await updateEmployee(initialData.name, {
                        department: formData.department || "",
                        designation: formData.designation || "",
                        branch: formData.branch || "",
                    });
                } catch (err) {
                    console.warn("Failed to update employee placement:", err);
                }

                return detailRes;
            } else {
                return createEmployee(cleanPayload as CreateEmployeePayload);
            }
        },
        onSuccess: async (_, variables) => {
            toast.success(`Karyawan berhasil ${isEdit ? "diperbarui" : "ditambahkan"}!`);

            // Optimistically update React Query cache so the table immediately reflects the updated data
            if (isEdit && initialData?.name) {
                queryClient.setQueryData(["employees-list"], (old: any) => {
                    if (!Array.isArray(old)) return old;
                    return old.map((emp: any) => {
                        if (emp.name === initialData.name) {
                            return {
                                ...emp,
                                employee_name: [variables.first_name, variables.middle_name, variables.last_name].filter(Boolean).join(" ").trim() || emp.employee_name,
                                department: variables.department,
                                designation: variables.designation,
                                branch: variables.branch,
                                ...variables,
                            };
                        }
                        return emp;
                    });
                });
            }

            await queryClient.invalidateQueries({ queryKey: ["employees-list"] });

            // Force Employee 360 to fetch the updated employee_name after saving.
            if (isEdit && initialData?.name) {
                await queryClient.invalidateQueries({
                    queryKey: ["employee-detail", initialData.name],
                });
            }

            router.push("/hrms/employees");
        },
        onError: (error: Error) => {
            toast.error(`Gagal: ${error.message}`);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        // Basic validation
        if (!form.first_name || !form.date_of_birth) {
            toast.error("Nama Depan dan Tanggal Lahir pada Profil Pribadi wajib diisi");
            return;
        }
        if (!form.date_of_joining) {
            toast.error("Tanggal Bergabung pada tab Pekerjaan wajib diisi");
            return;
        }
        
        mutation.mutate(form);
    };

    return (
        <div className="w-full space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-10 bg-background/95 backdrop-blur-md py-4 border-b">
                <div className="flex items-center gap-4">
                    <Button type="button" variant="outline" size="icon" onClick={() => router.back()} className="rounded-full shadow-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight uppercase text-zinc-900 dark:text-zinc-50">
                            {isEdit ? "Edit Karyawan" : "Tambah Karyawan"}
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Lengkapi informasi profil karyawan pada tab-tab di bawah.
                        </p>
                    </div>
                </div>

                {(!isEdit || isDirty) && (
                    <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-2 duration-200">
                        {isEdit && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setForm(initialFormValues)}
                                disabled={mutation.isPending}
                                className="text-zinc-600 dark:text-zinc-300"
                            >
                                Batal
                            </Button>
                        )}
                        <Button
                            type="button"
                            onClick={handleSubmit}
                            disabled={mutation.isPending}
                            className="gap-2 bg-[#CD4849] hover:bg-red-700 text-white shadow-md font-medium"
                        >
                            <Save className="h-4 w-4" />
                            {mutation.isPending ? "Menyimpan..." : (isEdit ? "Simpan Perubahan" : "Simpan Karyawan")}
                        </Button>
                    </div>
                )}
            </div>

            <form onSubmit={handleSubmit} className="w-full pb-8">
                <Tabs defaultValue="overview" className="w-full flex flex-col md:flex-row gap-8">
                    {/* Vertical Sidebar Menu */}
                    <div className="w-full md:w-64 shrink-0">
                        <div className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 shadow-sm sticky top-[100px]">
                            <TabsList className="flex flex-col w-full h-auto bg-transparent items-start justify-start p-0 space-y-1">
                                <TabsTrigger value="overview" className="w-full justify-start text-left rounded-lg px-4 py-2.5 font-medium transition-colors text-zinc-700 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white data-[state=active]:bg-red-50 data-[state=active]:text-[#CD4849] data-[state=active]:shadow-none border-none">Rincian Karyawan</TabsTrigger>
                            </TabsList>
                        </div>
                    </div>

                    {/* Main Content Area */}
                    <div className="flex-1 min-w-0">
                        <TabsContent value="overview" className="mt-0">
                            <div className="mb-6 mt-2">
                                <h2 className="text-xl font-bold tracking-tight">Rincian Karyawan</h2>
                                <p className="text-sm text-muted-foreground mt-1">Perbarui informasi profil dan pekerjaan karyawan.</p>
                            </div>

                            <div className="space-y-8">
                                {/* Informasi Pribadi */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Informasi Pribadi</h3>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label htmlFor="salutation" className="text-zinc-700 dark:text-zinc-400">Sapaan</Label>
                                            <Select value={form.salutation || ""} onValueChange={(v) => setForm({ ...form, salutation: v })}>
                                                <SelectTrigger id="salutation" className="bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 focus:ring-red-500">
                                                    <SelectValue placeholder="Pilih Sapaan" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {salutationOptions.map((salutation) => (
                                                        <SelectItem key={salutation} value={salutation}>{salutation}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="first_name" className="text-zinc-700 dark:text-zinc-400">Nama Depan <span className="text-red-500">*</span></Label>
                                            <Input id="first_name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="Nama Depan" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="middle_name" className="text-zinc-700 dark:text-zinc-400">Nama Tengah</Label>
                                            <Input id="middle_name" value={form.middle_name || ""} onChange={(e) => setForm({ ...form, middle_name: e.target.value })} placeholder="Nama Tengah (opsional)" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="last_name" className="text-zinc-700 dark:text-zinc-400">Nama Belakang</Label>
                                            <Input id="last_name" value={form.last_name || ""} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="Nama Belakang" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="gender" className="text-zinc-700 dark:text-zinc-400">Jenis Kelamin</Label>
                                            <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                                                <SelectTrigger className="bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 focus:ring-red-500"><SelectValue placeholder="Pilih Jenis Kelamin" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Male">Laki-laki</SelectItem>
                                                    <SelectItem value="Female">Perempuan</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="date_of_birth" className="text-zinc-700 dark:text-zinc-400">Tanggal Lahir <span className="text-red-500">*</span></Label>
                                            <Input id="date_of_birth" type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="blood_group" className="text-zinc-700 dark:text-zinc-400">Golongan Darah</Label>
                                            <Select value={form.blood_group || ""} onValueChange={(v) => setForm({ ...form, blood_group: v })}>
                                                <SelectTrigger id="blood_group" className="bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 focus:ring-red-500">
                                                    <SelectValue placeholder="Pilih Golongan Darah" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="A+">A+</SelectItem>
                                                    <SelectItem value="A-">A-</SelectItem>
                                                    <SelectItem value="B+">B+</SelectItem>
                                                    <SelectItem value="B-">B-</SelectItem>
                                                    <SelectItem value="AB+">AB+</SelectItem>
                                                    <SelectItem value="AB-">AB-</SelectItem>
                                                    <SelectItem value="O+">O+</SelectItem>
                                                    <SelectItem value="O-">O-</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="marital_status" className="text-zinc-700 dark:text-zinc-400">Status Pernikahan</Label>
                                            <Select value={form.marital_status || ""} onValueChange={(v) => setForm({ ...form, marital_status: v })}>
                                                <SelectTrigger className="bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 focus:ring-red-500">
                                                    <SelectValue placeholder="Pilih Status Pernikahan" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {maritalStatuses.length > 0 ? maritalStatuses.map((status) => (
                                                        <SelectItem key={status} value={status}>{status}</SelectItem>
                                                    )) : (
                                                        <>
                                                            <SelectItem value="Single">Single</SelectItem>
                                                            <SelectItem value="Married">Married</SelectItem>
                                                            <SelectItem value="Divorced">Divorced</SelectItem>
                                                            <SelectItem value="Widowed">Widowed</SelectItem>
                                                        </>
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="cell_number" className="text-zinc-700 dark:text-zinc-400">Nomor HP</Label>
                                            <Input id="cell_number" value={form.cell_number} onChange={(e) => setForm({ ...form, cell_number: e.target.value })} placeholder="Cth: 081234567890" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="personal_email" className="text-zinc-700 dark:text-zinc-400">Email Pribadi</Label>
                                            <Input id="personal_email" type="email" value={form.personal_email} onChange={(e) => setForm({ ...form, personal_email: e.target.value })} placeholder="budi@example.com" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="current_address" className="text-zinc-700 dark:text-zinc-400">Alamat Saat Ini</Label>
                                            <Textarea
                                                id="current_address"
                                                rows={3}
                                                value={form.current_address || ""}
                                                onChange={(e) => setForm({ ...form, current_address: e.target.value })}
                                                placeholder="Alamat saat ini"
                                                className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500 resize-none"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="permanent_address" className="text-zinc-700 dark:text-zinc-400">Alamat Tetap</Label>
                                            <Textarea
                                                id="permanent_address"
                                                rows={3}
                                                value={form.permanent_address || ""}
                                                onChange={(e) => setForm({ ...form, permanent_address: e.target.value })}
                                                placeholder="Alamat tetap"
                                                className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500 resize-none"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Informasi Kepegawaian */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Informasi Kepegawaian</h3>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {isEdit && (
                                            <div className="space-y-2">
                                                <Label htmlFor="employee_id" className="text-zinc-700 dark:text-zinc-400">ID Karyawan</Label>
                                                <Input id="employee_id" readOnly disabled value={initialData?.name || ""} className="bg-zinc-100 dark:bg-zinc-900/80 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 cursor-not-allowed" />
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <Label htmlFor="company_email" className="text-zinc-700 dark:text-zinc-400">Email Kantor</Label>
                                            <Input id="company_email" type="email" value={form.company_email || ""} onChange={(e) => setForm({ ...form, company_email: e.target.value })} placeholder="nama@perusahaan.com" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="date_of_joining" className="text-zinc-700 dark:text-zinc-400">Tanggal Gabung <span className="text-red-500">*</span></Label>
                                            <Input id="date_of_joining" type="date" value={form.date_of_joining} onChange={(e) => setForm({ ...form, date_of_joining: e.target.value })} className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="status" className="text-zinc-700 dark:text-zinc-400">Status Karyawan</Label>
                                            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                                                <SelectTrigger className="bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 focus:ring-red-500"><SelectValue placeholder="Pilih Status" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Active">Active</SelectItem>
                                                    <SelectItem value="Inactive">Inactive</SelectItem>
                                                    <SelectItem value="Suspended">Suspended</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="employment_type" className="text-zinc-700 dark:text-zinc-400">Tipe Karyawan</Label>
                                            <Select value={form.employment_type || ""} onValueChange={(v) => setForm({ ...form, employment_type: v })}>
                                                <SelectTrigger className="bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 focus:ring-red-500">
                                                    <SelectValue placeholder="Pilih Tipe Karyawan" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {employmentTypeOptions.map((type) => (
                                                        <SelectItem key={type} value={type}>{type}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="grade" className="text-zinc-700 dark:text-zinc-400">Golongan</Label>
                                            <Input id="grade" value={form.grade || ""} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="Cth: G7" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                    </div>
                                </div>

                                {/* Organisasi */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Organisasi</h3>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label htmlFor="company" className="text-zinc-700 dark:text-zinc-400">Perusahaan</Label>
                                            <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="branch" className="text-zinc-700 dark:text-zinc-400">Cabang</Label>
                                            <Combobox
                                                value={form.branch}
                                                onChange={(v) => setForm({ ...form, branch: (v as string) || "" })}
                                                placeholder="Pilih Cabang"
                                                searchPlaceholder="Cari cabang..."
                                                emptyMessage="Cabang tidak ditemukan."
                                                className="w-full justify-between h-9 min-h-9 bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 focus:ring-red-500 font-normal px-3 py-2 text-sm shadow-xs"
                                                options={branchOptions.map((b) => ({
                                                    label: b,
                                                    value: b,
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="department" className="text-zinc-700 dark:text-zinc-400">Departemen</Label>
                                            <Combobox
                                                value={form.department}
                                                onChange={(v) => setForm({ ...form, department: (v as string) || "" })}
                                                placeholder="Pilih Departemen"
                                                searchPlaceholder="Cari departemen..."
                                                emptyMessage="Departemen tidak ditemukan."
                                                className="w-full justify-between h-9 min-h-9 bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 focus:ring-red-500 font-normal px-3 py-2 text-sm shadow-xs"
                                                options={departmentOptions.map((dept) => ({
                                                    label: dept,
                                                    value: dept,
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="designation" className="text-zinc-700 dark:text-zinc-400">Jabatan</Label>
                                            <Combobox
                                                value={form.designation}
                                                onChange={(v) => setForm({ ...form, designation: (v as string) || "" })}
                                                placeholder="Pilih Jabatan"
                                                searchPlaceholder="Cari jabatan..."
                                                emptyMessage="Jabatan tidak ditemukan."
                                                className="w-full justify-between h-9 min-h-9 bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 focus:ring-red-500 font-normal px-3 py-2 text-sm shadow-xs"
                                                options={designationOptions.map((desig) => ({
                                                    label: desig,
                                                    value: desig,
                                                }))}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Atasan */}
                                    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                        <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                            <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Atasan</h3>
                                        </div>
                                        <div className="p-6 space-y-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="reports_to" className="text-zinc-700 dark:text-zinc-400">Atasan Langsung</Label>
                                                <Input id="reports_to" value={form.reports_to} onChange={(e) => setForm({ ...form, reports_to: e.target.value })} placeholder="ID Atasan (opsional)" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="leave_approver" className="text-zinc-700 dark:text-zinc-400">Penyetuju Cuti</Label>
                                                <Input id="leave_approver" value={form.leave_approver || ""} onChange={(e) => setForm({ ...form, leave_approver: e.target.value })} placeholder="ID / Email Penyetuju Cuti" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Identitas Sistem */}
                                    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                        <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                            <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Identitas Sistem</h3>
                                        </div>
                                        <div className="p-6">
                                            <div className="space-y-2">
                                                <Label className="text-zinc-700 dark:text-zinc-400">User ID Sistem</Label>
                                                <Input type="email" value={form.user_id || ""} onChange={(e) => setForm({ ...form, user_id: e.target.value })} placeholder="email@example.com" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Kontak Darurat */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Kontak Darurat</h3>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label className="text-zinc-700 dark:text-zinc-400">Nama Kontak Darurat</Label>
                                            <Input value={form.person_to_be_contacted || ""} onChange={(e) => setForm({ ...form, person_to_be_contacted: e.target.value })} placeholder="Nama kerabat" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-zinc-700 dark:text-zinc-400">No. Telepon Darurat</Label>
                                            <Input value={form.emergency_phone_number || ""} onChange={(e) => setForm({ ...form, emergency_phone_number: e.target.value })} placeholder="08..." className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-zinc-700 dark:text-zinc-400">Hubungan</Label>
                                            <Input value={form.relation || ""} onChange={(e) => setForm({ ...form, relation: e.target.value })} placeholder="Cth: Ayah, Ibu, Saudara" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                    </div>
                                </div>

                                {/* Informasi Bank */}
                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
                                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Informasi Bank</h3>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label className="text-zinc-700 dark:text-zinc-400">Nama Bank</Label>
                                            <Input value={form.bank_name || ""} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} placeholder="Cth: BCA, Mandiri" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-zinc-700 dark:text-zinc-400">Nomor Rekening</Label>
                                            <Input value={form.bank_ac_no || ""} onChange={(e) => setForm({ ...form, bank_ac_no: e.target.value })} placeholder="Nomor rekening" className="bg-white text-zinc-900 border-zinc-200 placeholder:text-zinc-400 dark:bg-zinc-900/50 dark:text-zinc-50 dark:border-zinc-800 dark:placeholder:text-zinc-500 focus-visible:ring-red-500" />
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800">
                                    <Button type="button" variant="outline" onClick={() => router.back()}>Batal</Button>
                                    <Button 
                                        type="submit" 
                                        disabled={mutation.isPending} 
                                        className="px-8 gap-2 bg-[#CD4849] hover:bg-red-700 text-white shadow-md"
                                    >
                                        <Save className="h-4 w-4" />
                                        {mutation.isPending ? "Menyimpan..." : "Simpan Data"}
                                    </Button>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="attendance" className="mt-0">
                            <div className="mb-6 mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-xl font-bold tracking-tight">Attendance</h2>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Ringkasan kehadiran{attendanceSummary?.period ? ` (${attendanceSummary.period})` : ""}.
                                    </p>
                                </div>
                                <PeriodFilter
                                    defaultMonth={selectedMonth}
                                    defaultYear={selectedYear}
                                    onFilterChange={(m: string, y: string) => {
                                        setSelectedMonth(m);
                                        setSelectedYear(y);
                                    }}
                                />
                            </div>

                            {attendanceSummary ? (
                                <div className="space-y-6">
                                    {/* Summary Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <Card className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm relative overflow-hidden">
                                            <CardContent className="p-4 flex flex-col h-full">
                                                <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">TOTAL HARI KERJA</p>
                                                <p className="text-3xl font-bold mt-1 text-zinc-900 dark:text-zinc-50">{attendanceSummary.total_recorded}</p>
                                                <div className="mt-auto pt-3 text-xs text-muted-foreground font-medium">
                                                    dari total hari kerja bulan ini
                                                </div>
                                            </CardContent>
                                        </Card>

                                        <Card className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 shadow-sm relative overflow-hidden">
                                            <CardContent className="p-4 flex flex-col h-full">
                                                <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">Hadir (Presensi + Cuti Berbayar)</p>
                                                <p className="text-3xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">{attendanceSummary.present}</p>
                                                <div className="mt-auto pt-3 text-xs text-emerald-700/80 dark:text-emerald-400/80 font-medium">
                                                    WFO: {attendanceSummary.wfo} · WFH: {attendanceSummary.wfh} · Cuti: {attendanceSummary.paidLeaveCount}
                                                </div>
                                            </CardContent>
                                        </Card>

                                        <Card className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/40 shadow-sm relative overflow-hidden">
                                            <CardContent className="p-4 flex flex-col h-full">
                                                <p className="text-sm font-medium text-red-800 dark:text-red-300">Tidak Hadir</p>
                                                <p className="text-3xl font-bold mt-1 text-red-600 dark:text-red-400">{attendanceSummary.absent}</p>
                                                <div className="mt-auto pt-3 text-xs text-red-700/80 dark:text-red-400/80 font-medium">
                                                    Alpha: {attendanceSummary.pureAbsent} · Cuti Tanpa Gaji: {attendanceSummary.unpaidLeaveCount}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    {/* Attendance Rate */}
                                    {attendanceSummary.total_recorded > 0 && (
                                        <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
                                            <CardContent className="p-6">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                                                    <div>
                                                        <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">% Tingkat Kehadiran Kerja</span>
                                                        <p className="text-xs text-muted-foreground mt-0.5">
                                                            % Kehadiran = [ Total Hadir (Presensi + Cuti Berbayar) ÷ Total Hari Kerja ] × 100%
                                                        </p>
                                                    </div>
                                                    <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                                                        {attendanceSummary.rate}%
                                                    </span>
                                                </div>
                                                <Progress
                                                    value={attendanceSummary.rate}
                                                    className="h-2.5"
                                                />
                                            </CardContent>
                                        </Card>
                                    )}

                                    {/* Breakdown List */}
                                    <div className="mt-8 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                        <div className="bg-zinc-50 dark:!bg-[#111111] border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
                                            <h3 className="font-semibold text-zinc-800 dark:text-zinc-50">Rincian Kehadiran</h3>
                                            <span className="text-xs text-muted-foreground">{sortedAttendanceList.length} hari kerja</span>
                                        </div>
                                        {sortedAttendanceList.length > 0 ? (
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
                                                        {sortedAttendanceList.map((record: any, i: number) => {
                                                            const rawStatus = (record.status || "").trim();
                                                            const isPendingToday = rawStatus === "Belum Check In";
                                                            const isLeave = rawStatus.toLowerCase() === "on leave" || rawStatus.toLowerCase() === "cuti";
                                                            const isUnpaid = isLeave && isUnpaidLeave(record.leave_type);
                                                            const isPresent = !isPendingToday && !isUnpaid && (rawStatus === "Present" || rawStatus === "Work From Home" || rawStatus.toLowerCase() === "hadir" || isLeave);
                                                            const attType = (isPresent && !isLeave) ? getAttendanceType(record) : null;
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
                                                                        {isPendingToday ? (
                                                                            <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400">
                                                                                Belum Check In
                                                                            </Badge>
                                                                        ) : isLeave ? (
                                                                            isUnpaid ? (
                                                                                <Badge variant="outline" className="text-xs bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-400">
                                                                                    {record.leave_type ? `Cuti: ${record.leave_type}` : "Cuti Tanpa Gaji"} (Tidak Hadir)
                                                                                </Badge>
                                                                            ) : (
                                                                                <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                                                    {record.leave_type ? `Cuti: ${record.leave_type}` : "Cuti"} (Hadir)
                                                                                </Badge>
                                                                            )
                                                                        ) : (
                                                                            <Badge variant="outline" className={`text-xs ${
                                                                                isPresent
                                                                                    ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                                                    : "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/40 dark:text-red-400"
                                                                            }`}>
                                                                                {isPresent ? "Hadir" : (record.status || "Tidak Hadir")}
                                                                            </Badge>
                                                                        )}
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
                                    {activeLeaveBalance.map((lb: any) => {
                                        const allocated = lb.allocated ?? 0;
                                        const used = lb.used ?? 0;
                                        const balance = lb.balance ?? 0;
                                        const approvedDays = lb.approvedDays ?? 0;
                                        const pendingDays = lb.pendingDays ?? 0;

                                        const approvedPercent = allocated > 0 ? Math.min(100, Math.round((approvedDays / allocated) * 100)) : 0;
                                        const pendingPercent = allocated > 0 ? Math.min(100 - approvedPercent, Math.round((pendingDays / allocated) * 100)) : 0;

                                        return (
                                            <Card
                                                key={lb.leave_type}
                                                className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm"
                                            >
                                                <CardContent className="p-5">
                                                    <div className="flex justify-between items-start mb-3">
                                                        <div>
                                                            <h4 className="font-semibold text-zinc-800 dark:text-zinc-50">
                                                                {lb.leave_type}
                                                            </h4>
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

                        <TabsContent value="activity" className="mt-0">
                            <div className="mb-6 mt-2">
                                <h2 className="text-xl font-bold tracking-tight">Activity & Audit Trail</h2>
                                <p className="text-sm text-muted-foreground mt-1">
                                    Riwayat aktivitas dan perubahan terkait karyawan.
                                </p>
                            </div>

                            <div className="space-y-8">
                                {expandedRecentActivity.length > 0 && (
                                    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                        <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center gap-2">
                                            <Activity className="h-4 w-4 text-zinc-500 dark:text-[#8f8f8f]" />
                                            <h3 className="font-semibold text-zinc-800 dark:text-zinc-50">Aktivitas Terbaru</h3>
                                        </div>
                                        <div className="divide-y divide-slate-100 dark:divide-[#242424]/50">
                                            {expandedRecentActivity.map((act: any, i: number) => {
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

                                                const empFullName = [initialData?.first_name, initialData?.middle_name, initialData?.last_name].filter(Boolean).join(" ").trim() || initialData?.employee_name || "Karyawan";
                                                const meta = getRecentActivityMeta(act, att, inLog, outLog, leaveApp, auditEntry, empFullName);

                                                return (
                                                    <div key={(act.name || act.type || "activity") + i} className="px-6 py-4 flex items-start gap-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors">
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

                                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                                    <div className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center gap-2">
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
                                                    <div
                                                        key={`${entry.document_name}-${i}`}
                                                        className="px-6 py-4 flex items-start gap-4"
                                                    >
                                                        <div
                                                            className={`mt-0.5 p-1.5 rounded-full shrink-0 border ${actionMeta.badgeClass}`}
                                                        >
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
                                                                    <span className="text-xs rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 px-2 py-0.5 text-zinc-500 dark:text-[#8f8f8f]">
                                                                        {entry.document_type}
                                                                    </span>
                                                                )}
                                                                {entry.document_name && (
                                                                    <span className="text-xs text-zinc-400 font-mono">
                                                                        {entry.document_name}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <span className="text-xs text-zinc-400 shrink-0">
                                                            {timeAgo(entry.creation)}
                                                        </span>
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
            </form>
        </div>
    );
}
