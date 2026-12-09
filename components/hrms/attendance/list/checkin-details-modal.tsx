"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import {
    LogIn,
    LogOut,
    MonitorSmartphone,
    MapPin,
    Loader2,
    Lock,
    FileCheck,
    Calendar,
    FileText,
    AlertCircle,
} from "lucide-react";
import dynamic from "next/dynamic";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { 
    fetchEmployeeCheckins, 
    fetchLeaveApplications,
    fetchAttendanceDetail,
    fetchLeaveApplicationDetail,
} from "@/lib/api-hrms";
import { reverseGeocode, isZeroCoord } from "@/lib/reverse-geocode";
import { resolveAttendanceTimes } from "./attendance-time-utils";

const LocationMap = dynamic(() => import('./location-map').then(m => m.LocationMap), { 
    ssr: false, 
    loading: () => <Skeleton className="h-[250px] w-full mt-2" /> 
});

/** Returns true if the record has usable GPS coordinates (not null/NaN/zero). */
function hasValidCoords(lat: any, lng: any): boolean {
    const la = parseFloat(lat);
    const lo = parseFloat(lng);
    return !isNaN(la) && !isNaN(lo) && !isZeroCoord(la, lo);
}

function isEmployeeAccount(userCandidate: any, record: any, fallbackDoc?: any): boolean {
    if (!userCandidate) return false;
    const cand = String(userCandidate).trim().toLowerCase();
    if (!cand) return false;

    // Never consider Administrator or Admin as an employee account
    if (cand === "administrator" || cand === "admin" || cand === "system" || cand === "sistem") {
        return false;
    }

    // Check against employee ID (e.g. "TMAN-01-2108")
    const empId = record?.employee || fallbackDoc?.employee;
    if (empId && cand === String(empId).trim().toLowerCase()) {
        return true;
    }

    // Check against record creator/owner (which represents the employee's user account)
    const owner = record?.owner || fallbackDoc?.owner;
    if (owner && cand === String(owner).trim().toLowerCase()) {
        return true;
    }

    // Check against user_id or employee_email if available
    const userId = record?.user_id || record?.employee_email || fallbackDoc?.user_id || fallbackDoc?.employee_email;
    if (userId && cand === String(userId).trim().toLowerCase()) {
        return true;
    }

    // Check against employee name (e.g. "Devira Oktavia" -> cand="deviraoktavia18" or "deviraoktavia")
    const empName = record?.employee_name || fallbackDoc?.employee_name;
    if (empName) {
        const cleanEmpName = String(empName).toLowerCase().replace(/[^a-z0-9]/g, "");
        const cleanCand = cand.replace(/[^a-z0-9]/g, "");
        if (cleanEmpName && cleanCand) {
            if (cleanCand === cleanEmpName || cleanCand.startsWith(cleanEmpName) || cleanEmpName.startsWith(cleanCand)) {
                return true;
            }
        }
    }

    return false;
}

export function formatSubmitterName(raw: string): string {
    let s = String(raw || "").trim();
    if (!s) return "";

    if (s.includes("@")) {
        s = s.split("@")[0];
    }

    const lower = s.toLowerCase();
    if (lower === "administrator") {
        return "Administrator";
    }
    if (lower === "admin") {
        return "Admin";
    }
    if (lower === "system" || lower === "sistem") {
        return "Sistem";
    }

    return s;
}

export function getSubmissionInfo(record: any, fallbackDoc?: any) {
    if (!record) return null;
    const ds = Number(record.docstatus ?? fallbackDoc?.docstatus ?? 0);
    if (ds !== 1) return null;

    // 1. Direct explicit submitter from backend API (mytma.api.web_attendance.list)
    const apiSubmitter =
        record.submitted_by_name ||
        fallbackDoc?.submitted_by_name ||
        record.submitted_by ||
        fallbackDoc?.submitted_by;

    let rawSubmitter = "";

    if (apiSubmitter) {
        // Direct submitter from backend API is trusted and should not be filtered out
        rawSubmitter = String(apiSubmitter).trim();
    } else {
        // 2. Fallback for custom / legacy approver fields
        const explicitApprover =
            record.custom_submitted_by ||
            record.approved_by ||
            record.custom_approved_by ||
            record.approver ||
            record.custom_approver ||
            record.leave_approver ||
            fallbackDoc?.custom_submitted_by ||
            fallbackDoc?.approved_by ||
            fallbackDoc?.custom_approved_by ||
            fallbackDoc?.approver ||
            fallbackDoc?.leave_approver;

        if (explicitApprover) {
            rawSubmitter = String(explicitApprover).trim();
        } else {
            // 3. Fallback to modified_by IF it does not match the employee
            const modifier = record.modified_by || fallbackDoc?.modified_by;
            if (modifier && !isEmployeeAccount(modifier, record, fallbackDoc)) {
                rawSubmitter = String(modifier).trim();
            }
        }
    }

    // 4. Resolve submitter/approver name (DO NOT default to "Admin" - if not found, leave as null)
    const submitter = rawSubmitter ? formatSubmitterName(rawSubmitter) : null;

    // 4. Resolve submission timestamp (prioritizing explicit submit/approval times over generic modified)
    const rawTime =
        record.submitted_at ||
        record.submitted_date ||
        record.custom_submitted_at ||
        record.approval_time ||
        record.modified ||
        record.creation ||
        fallbackDoc?.submitted_at ||
        fallbackDoc?.submitted_date ||
        fallbackDoc?.custom_submitted_at ||
        fallbackDoc?.modified ||
        fallbackDoc?.creation;

    let timeStr = "";
    if (rawTime) {
        try {
            const cleanStr = String(rawTime).trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
            const d = new Date(cleanStr);
            if (!isNaN(d.getTime())) {
                const day = String(d.getDate()).padStart(2, "0");
                const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
                const month = months[d.getMonth()];
                const year = d.getFullYear();
                const hours = String(d.getHours()).padStart(2, "0");
                const minutes = String(d.getMinutes()).padStart(2, "0");

                const hasTime = String(rawTime).includes(":") || String(rawTime).includes("T");
                if (hasTime) {
                    timeStr = `${day} ${month} ${year}, ${hours}:${minutes} WIB`;
                } else {
                    timeStr = `${day} ${month} ${year}`;
                }
            } else {
                timeStr = String(rawTime);
            }
        } catch {
            timeStr = String(rawTime);
        }
    }

    return {
        submitter,
        time: timeStr,
        text: submitter
            ? (timeStr ? `Disubmit oleh ${submitter} pada ${timeStr}` : `Disubmit oleh ${submitter}`)
            : (timeStr ? `Disubmit pada ${timeStr}` : "Dokumen telah disubmit"),
    };
}

function CheckinLogItem({ 
    log,
}: { 
    log: any; 
}) {
    const [locationLabel, setLocationLabel] = useState<string | null>(null);
    const isCheckIn = log.log_type === "IN";
    
    useEffect(() => {
        let cancelled = false;

        if (log.is_leave) {
            return;
        }

        if (log.is_absent) {
            setLocationLabel("Lokasi tidak tercatat");
            return;
        }

        if (log.is_within_radius === true) {
            // BE already determined: inside a known office radius
            const name = log.location_name || "Kantor";
            const dist = log.distance_m != null ? ` (${Math.round(log.distance_m)}m)` : "";
            setLocationLabel(`Di Dalam Radius — ${name}${dist}`);
        } else if (log.is_within_radius === false && hasValidCoords(log.latitude, log.longitude)) {
            // Outside radius → reverse-geocode to get complete address
            setLocationLabel("Memuat lokasi...");
            reverseGeocode(parseFloat(log.latitude), parseFloat(log.longitude)).then(locationStr => {
                if (!cancelled) setLocationLabel(`Di Luar Radius — ${locationStr}`);
            });
        } else {
            // No GPS data at all
            setLocationLabel(log.custom_location || log.location || "-");
        }

        return () => { cancelled = true; };
    }, [log.is_leave, log.is_absent, log.is_within_radius, log.latitude, log.longitude, log.location_name, log.distance_m, log.custom_location, log.location]);

    const isManualWeb = log.is_manual_no_time || (!hasValidCoords(log.latitude, log.longitude) && !log.device_id);
    const deviceLabel = log.device_id 
        ? log.device_id 
        : (isManualWeb ? "Sistem Web / Manual" : "Aplikasi Mobile");

    const locationColor = log.is_leave
        ? "text-purple-600 dark:text-purple-400"
        : log.is_within_radius === true
        ? "text-emerald-600 dark:text-emerald-400"
        : log.is_within_radius === false
        ? "text-amber-600 dark:text-amber-400"
        : "text-muted-foreground";

    if (log.is_leave) {
        return (
            <div className="flex flex-col gap-3 p-4 rounded-lg border bg-card border-purple-200/70 dark:border-purple-900/40">
                <div className="flex items-start gap-4">
                    <div className="mt-0.5 shrink-0 p-2 rounded-full bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                        <Calendar className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-purple-700 dark:text-purple-300">
                                {log.leave_title || "Cuti / Izin"}
                            </p>
                            {log.leave_status && (
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 font-medium">
                                    {log.leave_status}
                                </span>
                            )}
                        </div>

                        {log.leave_desc && (
                            <p className="text-xs text-muted-foreground mt-1.5 italic bg-muted/40 p-2.5 rounded border border-border/50">
                                &quot;{log.leave_desc}&quot;
                            </p>
                        )}

                        <div className="flex flex-col gap-1.5 mt-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1.5 font-mono text-[11px] text-purple-600 dark:text-purple-400" title="Sumber Dokumen">
                                <FileText className="h-3.5 w-3.5 shrink-0" />
                                {log.leave_app_name ? `Dokumen Pengajuan: ${log.leave_app_name}` : (log.device_id || "Pencatatan Kehadiran HR")}
                            </span>

                            {log.leave_duration && (
                                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400" title="Periode Cuti">
                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                    Periode Cuti: {log.leave_duration}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (log.is_absent) {
        return (
            <div className="flex flex-col gap-3 p-4 rounded-lg border bg-card border-rose-200/70 dark:border-rose-900/40">
                <div className="flex items-start gap-4">
                    <div className="mt-0.5 shrink-0 p-2 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                            {log.absent_title || "Tidak Hadir (Alpha)"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            {log.absent_desc || "Tidak ada catatan check in maupun check out"}
                        </p>
                        <div className="flex flex-col gap-2 mt-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1.5" title="Sumber">
                                <MonitorSmartphone className="h-3.5 w-3.5" />
                                {log.device_id || "Sistem Presensi Otomatis"}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3 p-4 rounded-lg border bg-card">
            <div className="flex items-start gap-4">
                <div className={`mt-0.5 shrink-0 p-2 rounded-full ${isCheckIn ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-500" : "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-500"}`}>
                    {isCheckIn ? <LogIn className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">
                        {log.is_manual_no_time ? "Ditandai Hadir (Manual)" : (isCheckIn ? "Check In" : "Check Out")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                        {log.is_manual_no_time ? "Waktu tidak dicatat" : (log.time ? format(new Date(log.time), "HH:mm:ss", { locale: id }) : "-")}
                    </p>
                    <div className="flex flex-col gap-2 mt-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5" title="Device">
                            <MonitorSmartphone className="h-3.5 w-3.5" />
                            {deviceLabel}
                        </span>
                        <span className={`flex items-center gap-1.5 font-medium ${locationColor}`} title="Location">
                            <MapPin className="h-3.5 w-3.5" />
                            {locationLabel ?? "..."}
                        </span>
                    </div>
                </div>
            </div>
            
            {hasValidCoords(log.latitude, log.longitude) && (
                <div className="mt-1 lg:pl-12">
                    <LocationMap 
                        latitude={parseFloat(log.latitude)} 
                        longitude={parseFloat(log.longitude)} 
                        label={isCheckIn ? "Check In" : "Check Out"} 
                    />
                </div>
            )}
        </div>
    );
}

interface CheckinDetailsModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    record: any | null;
}

export function CheckinDetailsModal({ open, onOpenChange, record }: CheckinDetailsModalProps) {
    const statusLower = String(record?.status || "").toLowerCase();
    const isOnLeave = statusLower === "on leave" || statusLower === "cuti" || !!record?.leave_type;

    const { data: checkins, isLoading: isLoadingCheckins } = useQuery({
        queryKey: ["employee-checkins", record?.employee, record?.attendance_date],
        queryFn: () => fetchEmployeeCheckins({ employee: record?.employee, date: record?.attendance_date }),
        enabled: !!record?.employee && !!record?.attendance_date && open,
    });

    const { data: leaveAppsData, isLoading: isLoadingLeave } = useQuery({
        queryKey: ["employee-leave-details", record?.employee, record?.attendance_date],
        queryFn: async () => {
            const res = await fetchLeaveApplications({ employee: record?.employee, pageSize: 50 });
            return res.data || [];
        },
        enabled: !!record?.employee && !!record?.attendance_date && isOnLeave && open,
    });

    const matchingLeave = useMemo(() => {
        if (!leaveAppsData || leaveAppsData.length === 0 || !record?.attendance_date) return null;
        const attDate = record.attendance_date;
        return leaveAppsData.find((l: any) => {
            if (record?.leave_application && l.name === record.leave_application) return true;
            if (!l.from_date || !l.to_date) return false;
            return attDate >= l.from_date && attDate <= l.to_date;
        }) || null;
    }, [leaveAppsData, record?.attendance_date, record?.leave_application]);

    const { data: attendanceDetail, isLoading: isLoadingAttendanceDetail } = useQuery({
        queryKey: ["attendance-detail-doc", record?.name],
        queryFn: () => fetchAttendanceDetail(record?.name),
        enabled: !!record?.name && open,
    });

    const leaveDocName = record?.leave_application || matchingLeave?.name;
    const { data: leaveDetail, isLoading: isLoadingLeaveDetail } = useQuery({
        queryKey: ["leave-detail-doc", leaveDocName],
        queryFn: () => fetchLeaveApplicationDetail(leaveDocName),
        enabled: !!leaveDocName && isOnLeave && open,
    });

    const mergedRecord = useMemo(() => {
        return {
            ...record,
            ...(attendanceDetail || {}),
            submitted_by: record?.submitted_by || attendanceDetail?.submitted_by,
            submitted_by_name: record?.submitted_by_name || attendanceDetail?.submitted_by_name,
            submitted_at: record?.submitted_at || attendanceDetail?.submitted_at,
        };
    }, [record, attendanceDetail]);

    const mergedLeave = useMemo(() => {
        return {
            ...matchingLeave,
            ...(leaveDetail || {}),
        };
    }, [matchingLeave, leaveDetail]);

    const submissionInfo = useMemo(() => {
        return getSubmissionInfo(mergedRecord, mergedLeave);
    }, [mergedRecord, mergedLeave]);

    const isLoadingDetail = isLoadingAttendanceDetail || (isOnLeave && !!leaveDocName && isLoadingLeaveDetail);
    const isLoading = isLoadingCheckins || (isOnLeave && isLoadingLeave);

    const displayCheckins = useMemo(() => {
        if (checkins && checkins.length > 0) return checkins;

        const fallback: any[] = [];
        const { inTime, outTime } = resolveAttendanceTimes(record);
        const datePrefix = record?.attendance_date ? `${record.attendance_date} ` : "";
        if (inTime !== "-") {
            const inTimeStr = record?.in_time && record.in_time.includes(":") ? record.in_time : `${datePrefix}${inTime}:00`;
            fallback.push({
                log_type: "IN",
                time: inTimeStr,
                device_id: record?.device_id || record?.custom_device_id || null,
                custom_location: record?.custom_location || record?.location || "Lokasi tidak tercatat",
                latitude: record?.latitude || null,
                longitude: record?.longitude || null,
                is_within_radius: record?.is_within_radius ?? null,
                location_name: record?.location_name || null,
                distance_m: record?.distance_m || null,
            });
        }
        if (outTime !== "-") {
            const outTimeStr = record?.out_time && record.out_time.includes(outTime) ? record.out_time : `${datePrefix}${outTime}:00`;
            fallback.push({
                log_type: "OUT",
                time: outTimeStr,
                device_id: record?.device_id || record?.custom_device_id || null,
                custom_location: record?.custom_location || record?.location || "Lokasi tidak tercatat",
                latitude: record?.latitude || null,
                longitude: record?.longitude || null,
                is_within_radius: record?.is_within_radius ?? null,
                location_name: record?.location_name || null,
                distance_m: record?.distance_m || null,
            });
        }
        
        if (fallback.length === 0 && record) {
            const statusLower = String(record.status || "").toLowerCase();
            const isOnLeave = statusLower === "on leave" || statusLower === "cuti" || !!record.leave_type;
            const isAbsent = statusLower === "absent" || statusLower === "tidak hadir";

            if (isOnLeave) {
                const leaveTypeName = mergedLeave?.leave_type || record.leave_type;
                const leaveTitle = leaveTypeName ? `Cuti: ${leaveTypeName}` : "Cuti / Izin";
                const docName = mergedLeave?.name || record.leave_application;
                const desc = mergedLeave?.description || (docName ? `Pengajuan cuti resmi (${docName})` : "Karyawan tercatat sedang dalam masa cuti.");
                
                let durationStr: string | null = null;
                if (mergedLeave?.from_date && mergedLeave?.to_date) {
                    try {
                        const fromD = format(new Date(mergedLeave.from_date), "dd MMM yyyy", { locale: id });
                        const toD = format(new Date(mergedLeave.to_date), "dd MMM yyyy", { locale: id });
                        durationStr = mergedLeave.from_date === mergedLeave.to_date 
                            ? `${fromD} (${mergedLeave.total_leave_days || 1} Hari)`
                            : `${fromD} s/d ${toD} (${mergedLeave.total_leave_days || 1} Hari)`;
                    } catch {
                        durationStr = `${mergedLeave.from_date} s/d ${mergedLeave.to_date}`;
                    }
                }

                fallback.push({
                    is_leave: true,
                    time: mergedRecord.modified || mergedRecord.creation || mergedLeave?.modified || mergedLeave?.creation || null,
                    leave_title: leaveTitle,
                    leave_desc: desc,
                    leave_app_name: docName || null,
                    leave_status: mergedLeave?.status || (mergedRecord.docstatus === 1 ? "Disetujui" : null),
                    leave_duration: durationStr,
                    device_id: docName ? `Dokumen Cuti: ${docName}` : "Pencatatan Kehadiran HR",
                });
            } else if (isAbsent) {
                fallback.push({
                    is_absent: true,
                    time: null,
                    custom_location: "Lokasi tidak tercatat",
                    device_id: "Sistem Presensi Otomatis",
                    absent_title: "Tidak Hadir (Alpha)",
                    absent_desc: "Tidak ada catatan check in maupun check out",
                });
            } else {
                fallback.push({
                    log_type: "IN",
                    time: new Date().toISOString(),
                    is_manual_no_time: true,
                    device_id: null,
                    custom_location: record.custom_location || record.location || "Lokasi tidak tercatat",
                    latitude: record?.latitude || null,
                    longitude: record?.longitude || null,
                    is_within_radius: null,
                    location_name: null,
                    distance_m: null,
                });
            }
        }
        
        return fallback;
    }, [checkins, record, matchingLeave, mergedRecord, mergedLeave]);

    // Determine work arrangement label from checkins or record
    const workArrangementLabel = useMemo(() => {
        if (!record) return "-";
        const statusLower = String(record.status || "").toLowerCase();
        if (statusLower === "on leave" || statusLower === "cuti" || record.leave_type || matchingLeave) {
            const type = matchingLeave?.leave_type || record.leave_type;
            return type ? `Cuti (${type})` : "Cuti / Izin";
        }
        if (statusLower === "absent" || statusLower === "tidak hadir") {
            return "Tidak Hadir (Alpha)";
        }
        if (statusLower === "half day") {
            return "Setengah Hari (Half Day)";
        }

        // Try from first checkin
        const firstCheckin = checkins?.[0];
        const wa = firstCheckin?.work_arrangement || record?.work_arrangement || record?.custom_attendance_type || record?.attendance_type;
        if (wa === "WFA" || wa === "Work From Anywhere") return "Work From Anywhere";
        if (wa === "WFH" || wa === "Work From Home") return "Work From Home";
        if (wa === "WFO" || wa === "Work From Office") return "Work From Office";

        if (record.status === "Present") return "Work From Office";
        if (record.status === "Work From Home") return "Work From Home";
        return record.status || "-";
    }, [checkins, record]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] w-[95vw] p-4 sm:p-6">
                <DialogHeader>
                    <DialogTitle>Detail Log Kehadiran</DialogTitle>
                    <DialogDescription>
                        Riwayat Check In dan Check Out untuk {record?.employee_name || record?.employee} pada tanggal {record?.attendance_date ? format(new Date(record.attendance_date), "dd MMM yyyy", { locale: id }) : "-"}.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900 px-4 py-3 rounded-md border text-sm mt-3">
                    <span className="font-medium text-muted-foreground">Tipe Kehadiran / Status</span>
                    <span className="font-semibold">{workArrangementLabel}</span>
                </div>

                {submissionInfo ? (
                    <div className="rounded-lg border bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60 p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                                <Lock className="h-3.5 w-3.5" /> Dokumen Disubmit (Submitted)
                            </span>
                            <span className="text-zinc-500 font-mono text-[11px]">{record.name}</span>
                        </div>
                        <div className="text-zinc-600 dark:text-zinc-300 flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                            <span>
                                Disubmit oleh: <strong>{submissionInfo.submitter || "-"}</strong>
                            </span>
                            {submissionInfo.time ? (
                                <span>
                                    Waktu submit: <strong>{submissionInfo.time}</strong>
                                </span>
                            ) : isLoadingDetail ? (
                                <span className="text-zinc-400">
                                    Waktu submit: <em className="animate-pulse">Memuat jam...</em>
                                </span>
                            ) : null}
                        </div>
                    </div>
                ) : record?.docstatus === 0 ? (
                    <div className="rounded-lg border bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60 p-2.5 text-xs flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                            <FileCheck className="h-3.5 w-3.5" /> Status Dokumen: Draft (Belum Disubmit)
                        </span>
                        <span className="text-zinc-500 font-mono text-[11px]">{record.name}</span>
                    </div>
                ) : null}

                <div className="space-y-4 py-3 max-h-[55vh] overflow-y-auto pr-2">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                            <Loader2 className="h-8 w-8 animate-spin mb-4" />
                            <p>Memuat log kehadiran...</p>
                        </div>
                    ) : displayCheckins.length > 0 ? (
                        <div className="space-y-3">
                            {displayCheckins.map((log: any, idx: number) => (
                                <CheckinLogItem
                                    key={idx}
                                    log={log}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-muted-foreground">
                            <p>Tidak ada log Check In / Check Out yang ditemukan pada tanggal ini.</p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
