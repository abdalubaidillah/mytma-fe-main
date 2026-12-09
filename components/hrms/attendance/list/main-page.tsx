"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Plus,
    MoreHorizontal,
    Eye,
    Pencil,
    CalendarCheck,
    Clock,
    CheckCircle2,
    XCircle,
    UserX,
    MapPin,
    MapPinOff,
    Loader2,
    BarChart3,
    TrendingUp,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Lock,
    AlertTriangle,
    FileCheck,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";

import useProfile from "@/hooks/zustand/use-profile";
import useGeolocation from "@/hooks/use-geolocation";
import {
    fetchAttendance,
    createAttendance,
    fetchEmployees,
    fetchShifts,
    fetchShiftLocations,
    recordAttendanceManual,
    updateAttendance,
    deleteAttendance,
    bulkSubmitAttendance,
    type AttendanceRecord,
    type CreateAttendancePayload,
} from "@/lib/api-hrms";
import { CheckinDetailsModal, getSubmissionInfo } from "./checkin-details-modal";
import {
    getTimeOnly,
    calculateOutTimeFromInAndHours,
    formatTime,
    getLocalAttendanceTime,
    setLocalAttendanceTime,
    resolveAttendanceTimes,
} from "./attendance-time-utils";

function formatDate(dateStr?: string) {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getInitials(name?: string) {
    if (!name) return "?";
    return name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
}

// ─── StatCard ────────────────────────────────────────────────────────
function StatCard({
    title,
    value,
    icon: Icon,
    iconColor,
    loading,
    subtitle,
}: {
    title: string;
    value: number | string;
    icon: React.ElementType;
    iconColor: string;
    loading?: boolean;
    subtitle?: string;
}) {
    return (
        <Card className="py-4">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <Icon className={`h-5 w-5 ${iconColor}`} />
            </CardHeader>
            <CardContent className="px-4 pt-0">
                {loading ? (
                    <Skeleton className="h-8 w-16" />
                ) : (
                    <>
                        <div className="text-2xl font-bold">{value}</div>
                        {subtitle && (
                            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}

import { MONTHS, YEARS } from "@/components/ui/period-filter";

// ─── Hook: Attendance ────────────────────────────────────────────────
function useAttendanceQuery(filter: string, month: string, year: string, customDate?: Date) {
    const getDateParams = () => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        const formatDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const today = formatDate(now);
        const y = parseInt(year, 10) || now.getFullYear();

        switch (filter) {
            case "all":
                return { from_date: `${y}-01-01`, to_date: `${y}-12-31` };
            case "today":
                return { from_date: today, to_date: today };
            case "yesterday": {
                const yDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
                const yesterday = formatDate(yDate);
                return { from_date: yesterday, to_date: yesterday };
            }
            case "week": {
                const dayOfWeek = now.getDay();
                const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
                const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
                return { from_date: formatDate(monday), to_date: today };
            }
            case "month": {
                const m = parseInt(month, 10);
                const firstDay = `${y}-${pad(m)}-01`;
                const lastDateNum = new Date(y, m, 0).getDate();
                const lastDay = `${y}-${pad(m)}-${pad(lastDateNum)}`;
                return { from_date: firstDay, to_date: lastDay };
            }
            case "year": {
                const firstDay = `${y}-01-01`;
                const lastDay = `${y}-12-31`;
                return { from_date: firstDay, to_date: lastDay };
            }
            case "custom": {
                const dStr = customDate ? formatDate(customDate) : today;
                return { from_date: dStr, to_date: dStr };
            }
            default:
                return { from_date: `${y}-01-01`, to_date: `${y}-12-31` };
        }
    };

    const { from_date, to_date } = getDateParams();
    const pad = (n: number) => String(n).padStart(2, "0");
    const customDateKey = customDate ? `${customDate.getFullYear()}-${pad(customDate.getMonth() + 1)}-${pad(customDate.getDate())}` : "";

    return useQuery({
        queryKey: ["attendance-list", filter, month, year, customDateKey],
        queryFn: () => fetchAttendance({ from_date, to_date, limit: 10000 }),
        placeholderData: (prev) => prev,
    });
}

function useEmployeesList() {
    return useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
        staleTime: 5 * 60 * 1000,
    });
}

// ─── Add Attendance Dialog ───────────────────────────────────────────
function AddAttendanceDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const queryClient = useQueryClient();
    const { data: employees } = useEmployeesList();
    const { data: shifts } = useQuery({ queryKey: ["shifts"], queryFn: () => fetchShifts() });
    const { data: shiftLocations } = useQuery({ queryKey: ["shift-locations"], queryFn: () => fetchShiftLocations() });
    const geo = useGeolocation();

    const [form, setForm] = useState<CreateAttendancePayload & { shift_location?: string; in_time?: string; out_time?: string; custom_attendance_type?: string }>({
        employee: "",
        attendance_date: new Date().toISOString().split("T")[0],
        status: "Present",
        custom_attendance_type: "WFO",
        shift_location: "",
        shift: "",
        working_hours: 8,
        in_time: "08:00",
        out_time: "17:00",
    });

    // Auto-request location when dialog opens
    useEffect(() => {
        if (open && geo.isSupported && !geo.latitude) {
            geo.requestLocation();
        }
    }, [open]);

    const mutation = useMutation({
        mutationFn: recordAttendanceManual,
        onSuccess: () => {
            toast.success("Kehadiran berhasil dicatat");
            queryClient.invalidateQueries({ queryKey: ["attendance-list"] });
            onOpenChange(false);
            setForm({
                employee: "",
                attendance_date: new Date().toISOString().split("T")[0],
                status: "Present",
                custom_attendance_type: "WFO",
                shift_location: "",
                shift: "",
                working_hours: 8,
                in_time: "08:00",
                out_time: "17:00",
            });
        },
        onError: (error: Error) => {
            toast.error(`Gagal mencatat kehadiran: ${error.message}`);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.employee || !form.attendance_date) {
            toast.error("Karyawan dan tanggal wajib diisi");
            return;
        }
        let calculatedHours = form.working_hours || 0;
        if ((form.status === "Present" || form.status === "Work From Home") && form.in_time && form.out_time) {
            const inDate = new Date(`1970-01-01T${form.in_time}:00`);
            const outDate = new Date(`1970-01-01T${form.out_time}:00`);
            if (outDate <= inDate) {
                toast.error("Jam Check Out harus lebih besar dari jam Check In");
                return;
            }
            let diff = (outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60);
            calculatedHours = Math.round(diff * 100) / 100;
        } else if (form.status === "Absent" || form.status === "On Leave") {
            calculatedHours = 0;
        }

        mutation.mutate({
            employee_id: form.employee,
            date: form.attendance_date,
            status: form.status || "Present",
            custom_attendance_type: form.custom_attendance_type || "WFO",
            attendance_type: form.custom_attendance_type || "WFO",
            work_arrangement: form.custom_attendance_type === "WFH" || form.custom_attendance_type === "WFA" ? "WFA" : "WFO",
            location: form.shift_location || undefined,
            shift_type: form.shift || undefined,
            working_hours: calculatedHours,
            in_time: form.in_time ? `${form.attendance_date} ${form.in_time}:00` : undefined,
            out_time: form.out_time ? `${form.attendance_date} ${form.out_time}:00` : undefined,
        });
    };

    const handleStatusChange = (statusVal: string) => {
        let defaultHours = 8;
        if (statusVal === "Absent" || statusVal === "On Leave") defaultHours = 0;
        let defaultType = form.custom_attendance_type || "WFO";
        if (statusVal === "Work From Home") defaultType = "WFH";
        else if (statusVal === "Present" && defaultType === "WFH") defaultType = "WFO";
        setForm((prev) => ({
            ...prev,
            status: statusVal,
            custom_attendance_type: defaultType,
            working_hours: defaultHours,
        }));
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button className="gap-2 bg-red-600 hover:bg-red-700 text-white">
                    <Plus className="h-4 w-4" />
                    Catat Kehadiran
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold">Catat Kehadiran Karyawan</DialogTitle>
                    <DialogDescription className="text-muted-foreground mt-2">
                        Input data kehadiran karyawan. Lokasi akan otomatis dicatat.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="mt-4">
                    <div className="grid gap-6 py-4">
                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="employee" className="text-left font-semibold text-base">
                                Karyawan
                            </Label>
                            <Combobox
                                value={form.employee}
                                onChange={(v) => setForm({ ...form, employee: v as string })}
                                placeholder="Pilih Karyawan"
                                options={employees?.map((emp) => ({
                                    label: emp.employee_name || emp.name,
                                    value: emp.name,
                                })) || []}
                            />
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="date" className="text-left font-semibold text-base">
                                Tanggal
                            </Label>
                            <Input
                                id="date"
                                type="date"
                                value={form.attendance_date}
                                onChange={(e) =>
                                    setForm({ ...form, attendance_date: e.target.value })
                                }
                            />
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="status" className="text-left font-semibold text-base">
                                Status
                            </Label>
                            <Select
                                value={form.status}
                                onValueChange={handleStatusChange}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Present">Hadir (Present)</SelectItem>
                                    <SelectItem value="Work From Home">Work From Home (WFH)</SelectItem>
                                    <SelectItem value="Absent">Tidak Hadir (Absent)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="attendance_type" className="text-left font-semibold text-base">
                                Tipe Kehadiran
                            </Label>
                            <Select
                                value={form.custom_attendance_type || "WFO"}
                                onValueChange={(typeVal) => {
                                    let newStatus = form.status;
                                    if (typeVal === "WFH") newStatus = "Work From Home";
                                    else if (typeVal === "WFO" && newStatus === "Work From Home") newStatus = "Present";
                                    setForm((prev) => ({
                                        ...prev,
                                        custom_attendance_type: typeVal,
                                        status: newStatus,
                                    }));
                                }}
                            >
                                <SelectTrigger id="attendance_type">
                                    <SelectValue placeholder="Pilih Tipe Kehadiran" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WFO">WFO (Work From Office)</SelectItem>
                                    <SelectItem value="WFH">WFH (Work From Home)</SelectItem>
                                    <SelectItem value="WFA">WFA (Work From Anywhere)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="shift_location" className="text-left font-semibold text-base">
                                Lokasi Shift
                            </Label>
                            <Combobox
                                value={form.shift_location}
                                onChange={(v) => setForm({ ...form, shift_location: v as string })}
                                placeholder="Pilih Lokasi"
                                emptyMessage="Tidak ada lokasi"
                                options={(Array.isArray(shiftLocations) ? shiftLocations : ((shiftLocations as any)?.message || []))?.map((loc: any) => {
                                    const val = loc.name || loc.location_name;
                                    return {
                                        label: loc.location_name || loc.name,
                                        value: val,
                                    };
                                }) || []}
                            />
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="shift" className="text-left font-semibold text-base">
                                Tipe Shift
                            </Label>
                            <Combobox
                                value={form.shift}
                                onChange={(v) => setForm({ ...form, shift: v as string })}
                                placeholder="Pilih Shift"
                                emptyMessage="Tidak ada shift"
                                options={(Array.isArray(shifts) ? shifts : ((shifts as any)?.message || []))?.map((shift: any) => {
                                    const val = shift.name || shift.shift_type_name || shift.shift_name;
                                    return {
                                        label: shift.shift_type_name || shift.shift_name || shift.name,
                                        value: val,
                                    };
                                }) || []}
                            />
                        </div>

                        <div className="grid grid-cols-[140px_1fr_1fr] items-center gap-4">
                            <Label className="text-left font-semibold text-base">
                                Waktu
                            </Label>
                            <div>
                                <Label htmlFor="in_time" className="text-xs text-muted-foreground mb-1 block">Jam Check In</Label>
                                <Input
                                    id="in_time"
                                    type="time"
                                    value={form.in_time}
                                    onChange={(e) => setForm({ ...form, in_time: e.target.value })}
                                />
                            </div>
                            <div>
                                <Label htmlFor="out_time" className="text-xs text-muted-foreground mb-1 block">Jam Check Out</Label>
                                <Input
                                    id="out_time"
                                    type="time"
                                    value={form.out_time}
                                    onChange={(e) => setForm({ ...form, out_time: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="mt-4 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="px-8"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={mutation.isPending}
                            className="bg-red-600 hover:bg-red-700 text-white px-8"
                        >
                            {mutation.isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ─── Edit Attendance Dialog ──────────────────────────────────────────
function EditAttendanceDialog({
    open,
    onOpenChange,
    record,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    record: any | null;
}) {
    const queryClient = useQueryClient();
    const { data: shifts } = useQuery({ queryKey: ["shifts"], queryFn: () => fetchShifts() });
    const { data: shiftLocations } = useQuery({ queryKey: ["shift-locations"], queryFn: () => fetchShiftLocations() });

    const [form, setForm] = useState<{
        status: string;
        custom_attendance_type: string;
        shift_location: string;
        shift: string;
        working_hours: number;
        in_time: string;
        out_time: string;
    }>({
        status: "Present",
        custom_attendance_type: "WFO",
        shift_location: "",
        shift: "",
        working_hours: 8,
        in_time: "",
        out_time: "",
    });

    useEffect(() => {
        if (open && record) {
            const { inTime, outTime } = resolveAttendanceTimes(record, shifts);
            const isPresent = record.status === "Present" || record.status === "Work From Home" || record.status === "Hadir";
            const initialType = record.custom_attendance_type || record.attendance_type || (record.status === "Work From Home" ? "WFH" : "WFO");

            setForm({
                status: record.status || "Present",
                custom_attendance_type: initialType,
                shift_location: record.location || "",
                shift: record.shift || "",
                working_hours: record.working_hours || (isPresent ? 8 : 0),
                in_time: inTime !== "-" ? inTime : "",
                out_time: outTime !== "-" ? outTime : "",
            });
        }
    }, [open, record, shifts]);

    const mutation = useMutation({
        mutationFn: async (payload: any) => {
            if (payload.name && payload.name.startsWith("empty-")) {
                return recordAttendanceManual(payload);
            } else {
                // Gunakan updateAttendance untuk record yang sudah ada
                return updateAttendance(payload);
            }
        },
        onSuccess: () => {
            toast.success("Kehadiran berhasil disimpan");
            queryClient.invalidateQueries({ queryKey: ["attendance-list"] });
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(`Gagal menyimpan kehadiran: ${error.message}`);
        },
    });

    const handleInTimeChange = (newIn: string) => {
        let newHours = form.working_hours;
        if (newIn && form.out_time) {
            const inDate = new Date(`1970-01-01T${newIn}:00`);
            const outDate = new Date(`1970-01-01T${form.out_time}:00`);
            if (outDate > inDate) {
                const diff = (outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60);
                newHours = Math.round(diff * 100) / 100;
            }
        }
        setForm((prev) => ({ ...prev, in_time: newIn, working_hours: newHours }));
    };

    const handleOutTimeChange = (newOut: string) => {
        let newHours = form.working_hours;
        if (form.in_time && newOut) {
            const inDate = new Date(`1970-01-01T${form.in_time}:00`);
            const outDate = new Date(`1970-01-01T${newOut}:00`);
            if (outDate > inDate) {
                const diff = (outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60);
                newHours = Math.round(diff * 100) / 100;
            }
        }
        setForm((prev) => ({ ...prev, out_time: newOut, working_hours: newHours }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!record) return;

        let calculatedHours = form.working_hours || 0;
        if ((form.status === "Present" || form.status === "Work From Home") && form.in_time && form.out_time) {
            const inDate = new Date(`1970-01-01T${form.in_time}:00`);
            const outDate = new Date(`1970-01-01T${form.out_time}:00`);
            if (outDate <= inDate) {
                toast.error("Jam Check Out harus lebih besar dari jam Check In");
                return;
            }
            let diff = (outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60);
            calculatedHours = Math.round(diff * 100) / 100;
        } else if (form.status === "Absent" || form.status === "On Leave") {
            calculatedHours = 0;
        }

        // Save to localStorage for instant persistence across table & re-opening edit dialog
        if (record.name && (form.in_time || form.out_time)) {
            setLocalAttendanceTime(record.name, {
                in_time: form.in_time,
                out_time: form.out_time,
            });
        }

        mutation.mutate({
            name: record.name,
            employee_id: record.employee,
            attendance_date: record.attendance_date,
            date: record.attendance_date,
            status: form.status,
            custom_attendance_type: form.custom_attendance_type,
            attendance_type: form.custom_attendance_type,
            work_arrangement: form.custom_attendance_type,
            location: form.shift_location || undefined,
            shift_type: form.shift || undefined,
            working_hours: calculatedHours,
            in_time: form.in_time ? `${record.attendance_date} ${form.in_time}:00` : undefined,
            out_time: form.out_time ? `${record.attendance_date} ${form.out_time}:00` : undefined,
            check_in: form.in_time ? `${record.attendance_date} ${form.in_time}:00` : undefined,
            check_out: form.out_time ? `${record.attendance_date} ${form.out_time}:00` : undefined,
            time_in: form.in_time || undefined,
            time_out: form.out_time || undefined,
        });
    };

    const handleStatusChange = (statusVal: string) => {
        let defaultHours = 8;
        let newInTime = form.in_time;
        let newOutTime = form.out_time;

        if (statusVal === "Absent" || statusVal === "On Leave" || statusVal === "Tidak Hadir" || statusVal === "Cuti") {
            defaultHours = 0;
            newInTime = "";
            newOutTime = "";
        } else {
            // If changing to Present / Work From Home and times are empty, set defaults
            if (!newInTime) {
                const shiftMatch = Array.isArray(shifts) ? shifts.find((s: any) => s.name === form.shift || s.shift_type_name === form.shift) : null;
                newInTime = getTimeOnly(shiftMatch?.start_time) || "08:00";
            }
            if (!newOutTime) {
                newOutTime = calculateOutTimeFromInAndHours(newInTime, form.working_hours || defaultHours) || "17:00";
            }
        }

        let newAttendanceType = form.custom_attendance_type;
        if (statusVal === "Work From Home") newAttendanceType = "WFH";
        else if (statusVal === "Present" && newAttendanceType === "WFH") newAttendanceType = "WFO";

        setForm((prev) => ({
            ...prev,
            status: statusVal,
            custom_attendance_type: newAttendanceType,
            working_hours: defaultHours,
            in_time: newInTime,
            out_time: newOutTime,
        }));
    };

    if (!record) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold">Edit Kehadiran</DialogTitle>
                    <DialogDescription className="text-muted-foreground mt-2">
                        Edit data kehadiran untuk {record.employee_name} pada tanggal {formatDate(record.attendance_date)}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="mt-4">
                    <div className="grid gap-6 py-4">
                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="status" className="text-left font-semibold text-base">
                                Status
                            </Label>
                            <Select
                                value={form.status}
                                onValueChange={handleStatusChange}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Present">Hadir (Present)</SelectItem>
                                    <SelectItem value="Work From Home">Work From Home (WFH)</SelectItem>
                                    <SelectItem value="Absent">Tidak Hadir (Absent)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="edit_attendance_type" className="text-left font-semibold text-base">
                                Tipe Kehadiran
                            </Label>
                            <Select
                                value={form.custom_attendance_type || "WFO"}
                                onValueChange={(typeVal) => {
                                    let newStatus = form.status;
                                    if (typeVal === "WFH") newStatus = "Work From Home";
                                    else if (typeVal === "WFO" && newStatus === "Work From Home") newStatus = "Present";
                                    setForm((prev) => ({
                                        ...prev,
                                        custom_attendance_type: typeVal,
                                        status: newStatus,
                                    }));
                                }}
                            >
                                <SelectTrigger id="edit_attendance_type">
                                    <SelectValue placeholder="Pilih Tipe Kehadiran" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="WFO">WFO (Work From Office)</SelectItem>
                                    <SelectItem value="WFH">WFH (Work From Home)</SelectItem>
                                    <SelectItem value="WFA">WFA (Work From Anywhere)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="shift_location" className="text-left font-semibold text-base">
                                Lokasi Shift
                            </Label>
                            <Combobox
                                value={form.shift_location}
                                onChange={(v) => setForm({ ...form, shift_location: v as string })}
                                placeholder="Pilih Lokasi"
                                emptyMessage="Tidak ada lokasi"
                                options={(Array.isArray(shiftLocations) ? shiftLocations : ((shiftLocations as any)?.message || []))?.map((loc: any) => {
                                    const val = loc.name || loc.location_name;
                                    return {
                                        label: loc.location_name || loc.name,
                                        value: val,
                                    };
                                }) || []}
                            />
                        </div>

                        <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                            <Label htmlFor="shift" className="text-left font-semibold text-base">
                                Tipe Shift
                            </Label>
                            <Combobox
                                value={form.shift}
                                onChange={(v) => setForm({ ...form, shift: v as string })}
                                placeholder="Pilih Shift"
                                emptyMessage="Tidak ada shift"
                                options={(Array.isArray(shifts) ? shifts : ((shifts as any)?.message || []))?.map((shift: any) => {
                                    const val = shift.name || shift.shift_type_name || shift.shift_name;
                                    return {
                                        label: shift.shift_type_name || shift.shift_name || shift.name,
                                        value: val,
                                    };
                                }) || []}
                            />
                        </div>

                        <div className="grid grid-cols-[140px_1fr_1fr] items-center gap-4">
                            <Label className="text-left font-semibold text-base">
                                Waktu
                            </Label>
                            <div>
                                <Label htmlFor="in_time" className="text-xs text-muted-foreground mb-1 block">Jam Check In</Label>
                                <Input
                                    id="in_time"
                                    type="time"
                                    value={form.in_time}
                                    onChange={(e) => handleInTimeChange(e.target.value)}
                                />
                            </div>
                            <div>
                                <Label htmlFor="out_time" className="text-xs text-muted-foreground mb-1 block">Jam Check Out</Label>
                                <Input
                                    id="out_time"
                                    type="time"
                                    value={form.out_time}
                                    onChange={(e) => handleOutTimeChange(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="mt-4 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="px-8"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={mutation.isPending}
                            className="bg-red-600 hover:bg-red-700 text-white px-8"
                        >
                            {mutation.isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────
export default function MainPageAttendance() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const searchParam = searchParams.get("search") || searchParams.get("q") || "";
    const highlightParam = searchParams.get("highlight") || searchParam;
    const [highlightActive, setHighlightActive] = useState<boolean>(true);

    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<any>({});
    const [statusTab, setStatusTab] = useState(() => searchParams.get("status") ?? "all");
    const [addDialogOpen, setAddDialogOpen] = useState(false);
    const [periodMonth, setPeriodMonth] = useState<string>(String(new Date().getMonth() + 1));
    const [periodYear, setPeriodYear] = useState<string>(String(new Date().getFullYear()));
    const [customDate, setCustomDate] = useState<Date | undefined>(() => new Date());
    const [calendarMonth, setCalendarMonth] = useState<Date>(() => new Date());
    const [isSelectingYear, setIsSelectingYear] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [dateFilter, setDateFilter] = useState(() => {
        if (searchParams.get("date")) return searchParams.get("date") as string;
        return "all";
    });
    const [docStatusFilter, setDocStatusFilter] = useState<string>("all");
    const [bulkSubmitOpen, setBulkSubmitOpen] = useState(false);

    useEffect(() => {
        const hl = searchParams.get("highlight") || searchParams.get("search") || searchParams.get("q");
        if (hl) {
            setHighlightActive(true);
        }
        const d = searchParams.get("date");
        if (d) {
            setDateFilter(d);
        }
    }, [searchParams]);


    const getPeriodLabel = () => {
        switch (dateFilter) {
            case "all":
                return "Semua";
            case "today":
                return "Hari Ini";
            case "yesterday":
                return "Kemarin";
            case "week":
                return "Minggu Ini";
            case "month": {
                const now = new Date();
                const isCurrentMonthAndYear =
                    periodMonth === String(now.getMonth() + 1) &&
                    periodYear === String(now.getFullYear());
                if (isCurrentMonthAndYear) {
                    return "Bulan Ini";
                }
                const foundMonth = MONTHS.find((m) => m.value === periodMonth);
                return foundMonth ? `${foundMonth.label} ${periodYear}` : "Bulan";
            }
            case "custom": {
                if (!customDate) return "Pilih Tanggal";
                return format(customDate, "d MMMM yyyy", { locale: id });
            }
            default:
                return "Pilih Periode";
        }
    };

    const { isLoading: profileLoading, hasHydrated } = useProfile();
    const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
    const [detailsModalOpen, setDetailsModalOpen] = useState(false);

    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedEditRecord, setSelectedEditRecord] = useState<any | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedDeleteRecord, setSelectedDeleteRecord] = useState<any | null>(null);

    const queryClient = useQueryClient();
    const deleteMutation = useMutation({
        mutationFn: deleteAttendance,
        onSuccess: () => {
            toast.success("Kehadiran berhasil dibatalkan");
            queryClient.invalidateQueries({ queryKey: ["attendance-list"] });
            setDeleteDialogOpen(false);
            setSelectedDeleteRecord(null);
        },
        onError: (err) => {
            toast.error(err.message);
        }
    });

    const { data: allAttendance, isLoading, isError, isFetching } = useAttendanceQuery(dateFilter, periodMonth, periodYear, customDate);
    const { data: shifts } = useQuery({ queryKey: ["shifts"], queryFn: () => fetchShifts() });

    const attendanceList = useMemo(() => {
        if (!allAttendance) return [];
        let source = [...allAttendance];

        if (dateFilter === "all" || dateFilter === "year" || dateFilter === "month") {
            source = source.filter((item) => item.attendance_date?.startsWith(periodYear));
        } else if (dateFilter === "custom" && customDate) {
            const pad = (n: number) => String(n).padStart(2, "0");
            const dStr = `${customDate.getFullYear()}-${pad(customDate.getMonth() + 1)}-${pad(customDate.getDate())}`;
            source = source.filter((item) => item.attendance_date === dStr);
        }

        source.sort((a, b) => new Date(b.attendance_date).getTime() - new Date(a.attendance_date).getTime());

        let filtered = [...source];

        // DocStatus filter
        if (docStatusFilter !== "all") {
            const ds = parseInt(docStatusFilter, 10);
            filtered = filtered.filter((item) => item.docstatus === ds);
        }

        // Status tab filter
        if (statusTab !== "all") {
            if (statusTab === "Present") {
                filtered = filtered.filter((item) => item.status !== "Absent" && item.status !== "Tidak Hadir" && item.status !== "On Leave" && item.status !== "Cuti");
            } else if (statusTab === "Absent") {
                filtered = filtered.filter((item) => item.status === "Absent" || item.status === "Tidak Hadir");
            } else if (statusTab === "On Leave" || statusTab === "Cuti") {
                filtered = filtered.filter((item) => item.status === "On Leave" || item.status === "Cuti");
            } else {
                filtered = filtered.filter((item) => item.status === statusTab);
            }
        }

        // Search filter
        const searchValue = (
            (filters?.filters?.employee_name as string) ||
            (filters?.search as string) ||
            ""
        ).toLowerCase().trim();

        if (searchValue) {
            filtered = filtered.filter((item) =>
                item.employee_name?.toLowerCase().includes(searchValue) ||
                item.employee?.toLowerCase().includes(searchValue)
            );
        }

        return filtered;
    }, [allAttendance, statusTab, filters, dateFilter, periodYear, customDate, docStatusFilter]);

    const totalCount = attendanceList.length;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedAttendance = useMemo(() => {
        const start = pagination.pageIndex * pagination.pageSize;
        return attendanceList.slice(start, start + pagination.pageSize);
    }, [attendanceList, pagination]);

    // Auto navigate pagination to the page containing the highlighted record
    useEffect(() => {
        if (!highlightParam || !attendanceList.length) return;
        const hl = highlightParam.toLowerCase().trim();
        const matchIdx = attendanceList.findIndex(
            (r) =>
                (r.name && r.name.toLowerCase() === hl) ||
                (r.employee_name && r.employee_name.toLowerCase().includes(hl)) ||
                (r.employee && r.employee.toLowerCase() === hl)
        );
        if (matchIdx >= 0) {
            const targetPage = Math.floor(matchIdx / pagination.pageSize);
            if (targetPage !== pagination.pageIndex) {
                setPagination((prev) => ({ ...prev, pageIndex: targetPage }));
            }
        }
    }, [highlightParam, attendanceList, pagination.pageSize]);

    // Stats from currently visible data
    const stats = useMemo(() => {
        let source = allAttendance || [];
        if (dateFilter === "all" || dateFilter === "year" || dateFilter === "month") {
            source = source.filter((item) => item.attendance_date?.startsWith(periodYear));
        } else if (dateFilter === "custom" && customDate) {
            const pad = (n: number) => String(n).padStart(2, "0");
            const dStr = `${customDate.getFullYear()}-${pad(customDate.getMonth() + 1)}-${pad(customDate.getDate())}`;
            source = source.filter((item) => item.attendance_date === dStr);
        }
        const todayStr = new Date().toISOString().split("T")[0];
        const todayRecords = source.filter((i) => i.attendance_date === todayStr);

        const isPresentStatus = (status: string) => status !== "Absent" && status !== "Tidak Hadir" && status !== "On Leave" && status !== "Cuti";

        return {
            total: source.length,
            present: source.filter((i) => isPresentStatus(i.status)).length,
            absent: source.filter((i) => i.status === "Absent" || i.status === "Tidak Hadir").length,
            todayTotal: todayRecords.length,
            todayPresent: todayRecords.filter((i) => isPresentStatus(i.status)).length,
        };
    }, [allAttendance, dateFilter, periodYear, customDate]);

    // Attendance rate
    const attendanceRate = stats.total > 0
        ? Math.round((stats.present / stats.total) * 100)
        : 0;

    const loading = profileLoading || !hasHydrated;
    const tableLoading = loading || isLoading || isFetching;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Memuat data kehadiran...", { id: "attendance-loading" });
            return;
        }
        if (isError) {
            toast.error("Gagal memuat data kehadiran", { id: "attendance-loading" });
            return;
        }
        toast.dismiss("attendance-loading");
    }, [tableLoading, isError]);

    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    const onFiltersChange = (newFilters: any) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setFilters(newFilters);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        }, 500);
    };

    const getStatusBadge = (status: string) => {
        const map: Record<string, { dotColor: string; label: string; textColor: string }> = {
            Present: { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            "Work From Home": { dotColor: "bg-emerald-500", label: "HADIR", textColor: "text-emerald-600" },
            Late: { dotColor: "bg-amber-500", label: "TERLAMBAT", textColor: "text-amber-600" },
            Terlambat: { dotColor: "bg-amber-500", label: "TERLAMBAT", textColor: "text-amber-600" },
            "On Leave": { dotColor: "bg-purple-500", label: "CUTI / IZIN", textColor: "text-purple-600" },
            Cuti: { dotColor: "bg-purple-500", label: "CUTI / IZIN", textColor: "text-purple-600" },
            Absent: { dotColor: "bg-red-500", label: "TIDAK HADIR", textColor: "text-red-600" },
            "Tidak Hadir": { dotColor: "bg-red-500", label: "TIDAK HADIR", textColor: "text-red-600" },
        };
        const s = map[status] || { dotColor: "bg-gray-400", label: status, textColor: "text-muted-foreground" };
        return (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                <span className={`h-2 w-2 rounded-full ${s.dotColor}`} />
                <span className={s.textColor}>{s.label}</span>
            </span>
        );
    };



    const columns: ColumnDef<any>[] = [
        {
            accessorKey: "attendance_date",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Tanggal" />,
            cell: ({ row }) => <span className="font-medium">{formatDate(row.original.attendance_date)}</span>,
        },
        {
            accessorKey: "employee_name",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Karyawan" />,
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 bg-slate-200 dark:bg-slate-700">
                            <AvatarFallback className="text-xs font-semibold bg-slate-200 dark:bg-slate-700">
                                {getInitials(item.employee_name || item.employee)}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-medium text-sm leading-none">{item.employee_name || "-"}</p>
                            <p className="text-xs text-muted-foreground mt-1">{item.employee}</p>
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: "shift",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Shift" />,
            cell: ({ row }) => <span>{row.original.shift || "-"}</span>,
        },
        {
            accessorKey: "working_hours",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Jam Kerja" />,
            cell: ({ row }) => (
                <span>{row.original.working_hours ? `${row.original.working_hours} Jam` : "-"}</span>
            ),
        },
        {
            accessorKey: "status",
            header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
            cell: ({ row }) => getStatusBadge(row.original.status),
        },
        {
            id: "docstatus",
            header: () => <span className="text-xs text-muted-foreground">Doc Status</span>,
            cell: ({ row }) => {
                const item = row.original;
                const ds = item.docstatus;
                const corr = item.custom_correction_status;
                const subInfo = getSubmissionInfo(item);

                return (
                    <div className="flex flex-col gap-0.5 items-start">
                        {ds === 1 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                                <Lock className="h-3 w-3" /> Submitted
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                                <FileCheck className="h-3 w-3" /> Draft
                            </span>
                        )}

                        {ds === 1 && subInfo && (
                            <div 
                                className="flex flex-col text-[11px] text-zinc-500 dark:text-zinc-400 leading-tight mt-0.5"
                                title={subInfo.text}
                            >
                                {subInfo.time && <span className="font-mono text-[10px]">{subInfo.time}</span>}
                                {subInfo.submitter ? (
                                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate max-w-[130px]">
                                        oleh {subInfo.submitter}
                                    </span>
                                ) : null}
                            </div>
                        )}

                        {corr && (
                            <span
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded border leading-none mt-1 ${
                                    String(corr).toLowerCase() === "pending"
                                        ? "text-amber-700 border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300"
                                        : String(corr).toLowerCase() === "approved"
                                        ? "text-emerald-700 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        : String(corr).toLowerCase() === "expired"
                                        ? "text-zinc-600 border-zinc-300 bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-300"
                                        : "text-red-700 border-red-300 bg-red-50 dark:bg-red-950/40 dark:text-red-300"
                                }`}
                            >
                                {corr === "Pending" ? "Koreksi Pending" : corr === "Approved" ? "Dikoreksi" : corr === "Expired" ? "Koreksi Expired" : `Koreksi ${corr}`}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            id: "in_time",
            header: () => <span className="text-xs text-muted-foreground">Check In</span>,
            cell: ({ row }) => {
                const { inTime } = resolveAttendanceTimes(row.original, shifts);
                return <span className="font-mono">{inTime}</span>;
            },
        },
        {
            id: "out_time",
            header: () => <span className="text-xs text-muted-foreground">Check Out</span>,
            cell: ({ row }) => {
                const { outTime } = resolveAttendanceTimes(row.original, shifts);
                return <span className="font-mono">{outTime}</span>;
            },
        },
        {
            id: "actions",
            header: () => <span className="text-xs text-muted-foreground">Aksi</span>,
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2" onClick={() => { setSelectedRecord(row.original); setDetailsModalOpen(true); }}>
                            <Eye className="h-4 w-4" />
                            Lihat Detail
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2" onClick={() => { setSelectedEditRecord(row.original); setEditDialogOpen(true); }}>
                            <Pencil className="h-4 w-4" />
                            Edit Kehadiran
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2 text-red-600" onClick={() => { setSelectedDeleteRecord(row.original); setDeleteDialogOpen(true); }}>
                            <UserX className="h-4 w-4" />
                            Batalkan
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                </div>
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight uppercase">Daftar Kehadiran</h1>
                    <p className="text-muted-foreground text-sm">
                        Pantau dan kelola catatan kehadiran harian karyawan
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        className="gap-1.5 h-9 text-sm"
                        onClick={() => setBulkSubmitOpen(true)}
                    >
                        <Lock className="h-4 w-4" />
                        Submit Periode
                    </Button>
                    <AddAttendanceDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} />
                </div>
            </div>

            <div className="w-full space-y-3">
                {/* Period Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm text-muted-foreground font-medium">Periode:</span>
                        <DropdownMenu
                            open={dropdownOpen}
                            onOpenChange={(open) => {
                                setDropdownOpen(open);
                                if (!open) {
                                    setIsSelectingYear(false);
                                }
                            }}
                        >
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="h-9 min-w-[140px] justify-between text-sm font-medium border-input dark:bg-input/30 dark:hover:bg-input/50 px-3 py-2"
                                >
                                    <span>{getPeriodLabel()}</span>
                                    <ChevronDown className="size-4 opacity-50 ml-2" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-48">
                                <DropdownMenuItem
                                    className={dateFilter === "all" ? "bg-accent font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}
                                    onClick={() => {
                                        setDateFilter("all");
                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                    }}
                                >
                                    Semua
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className={dateFilter === "today" ? "bg-accent font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}
                                    onClick={() => {
                                        setDateFilter("today");
                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                    }}
                                >
                                    Hari Ini
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className={dateFilter === "yesterday" ? "bg-accent font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}
                                    onClick={() => {
                                        setDateFilter("yesterday");
                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                    }}
                                >
                                    Kemarin
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className={dateFilter === "week" ? "bg-accent font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}
                                    onClick={() => {
                                        setDateFilter("week");
                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                    }}
                                >
                                    Minggu Ini
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                {/* Submenu Bulan */}
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger className={dateFilter === "month" ? "bg-accent/50 font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}>
                                        <span>Bulan</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent className="w-56 max-h-[340px] overflow-y-auto p-1">
                                        {!isSelectingYear ? (
                                            <>
                                                {/* Year Stepper [<] 2026 v [>] */}
                                                <div
                                                    className="sticky top-0 z-10 flex items-center justify-between px-2 py-1.5 border-b border-border/60 bg-popover rounded-t-sm mb-1"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                    onPointerDown={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                >
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-accent"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            const newY = String(Number(periodYear) - 1);
                                                            setPeriodYear(newY);
                                                            setCalendarMonth(new Date(Number(newY), parseInt(periodMonth, 10) - 1, 1));
                                                        }}
                                                    >
                                                        <ChevronLeft className="h-4 w-4" />
                                                    </Button>
                                                    <button
                                                        type="button"
                                                        className="flex items-center gap-1 px-2 py-0.5 rounded text-sm font-semibold select-none tracking-wide text-foreground hover:bg-accent transition-colors cursor-pointer group"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            setIsSelectingYear(true);
                                                        }}
                                                        title="Klik untuk memilih tahun langsung"
                                                    >
                                                        <span>{periodYear}</span>
                                                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-transform" />
                                                    </button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-accent"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            const newY = String(Number(periodYear) + 1);
                                                            setPeriodYear(newY);
                                                            setCalendarMonth(new Date(Number(newY), parseInt(periodMonth, 10) - 1, 1));
                                                        }}
                                                    >
                                                        <ChevronRight className="h-4 w-4" />
                                                    </Button>
                                                </div>

                                                <DropdownMenuItem
                                                    className={
                                                        dateFilter === "month" &&
                                                        periodMonth === String(new Date().getMonth() + 1) &&
                                                        periodYear === String(new Date().getFullYear())
                                                            ? "bg-accent font-medium cursor-pointer text-sm"
                                                            : "cursor-pointer text-sm"
                                                    }
                                                    onClick={() => {
                                                        const now = new Date();
                                                        setDateFilter("month");
                                                        setPeriodMonth(String(now.getMonth() + 1));
                                                        setPeriodYear(String(now.getFullYear()));
                                                        setCalendarMonth(now);
                                                        setCustomDate(now);
                                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                                    }}
                                                >
                                                    Bulan Ini ({MONTHS[new Date().getMonth()]?.label})
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                {MONTHS.map((m) => (
                                                    <DropdownMenuItem
                                                        key={m.value}
                                                        className={dateFilter === "month" && periodMonth === m.value ? "bg-accent font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}
                                                        onClick={() => {
                                                            const mNum = parseInt(m.value, 10);
                                                            const yNum = parseInt(periodYear, 10);
                                                            const newMDate = new Date(yNum, mNum - 1, 1);
                                                            setDateFilter("month");
                                                            setPeriodMonth(m.value);
                                                            setCalendarMonth(newMDate);
                                                            setCustomDate(newMDate);
                                                            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                                        }}
                                                    >
                                                        {m.label}
                                                    </DropdownMenuItem>
                                                ))}
                                            </>
                                        ) : (
                                            <>
                                                {/* Year Picker Grid Header */}
                                                <div
                                                    className="sticky top-0 z-10 flex items-center justify-between px-2 py-1.5 border-b border-border/60 bg-popover rounded-t-sm mb-1"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                    onPointerDown={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground px-1 py-0.5 rounded hover:bg-accent cursor-pointer"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            e.stopPropagation();
                                                            setIsSelectingYear(false);
                                                        }}
                                                    >
                                                        <ChevronLeft className="h-3.5 w-3.5" />
                                                        <span>Kembali</span>
                                                    </button>
                                                    <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                                                        Pilih Tahun
                                                    </span>
                                                </div>

                                                {/* Year Grid */}
                                                <div
                                                    className="grid grid-cols-3 gap-1.5 p-1.5"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                    onPointerDown={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                    }}
                                                >
                                                    {YEARS.map((y) => {
                                                        const isSelected = periodYear === y.value;
                                                        return (
                                                            <button
                                                                key={y.value}
                                                                type="button"
                                                                className={cn(
                                                                    "flex items-center justify-center py-2 px-1 text-xs font-medium rounded-md transition-colors cursor-pointer",
                                                                    isSelected
                                                                        ? "bg-red-600 text-white font-semibold shadow-sm"
                                                                        : "hover:bg-accent hover:text-foreground text-muted-foreground"
                                                                )}
                                                                onClick={(e) => {
                                                                    e.preventDefault();
                                                                    e.stopPropagation();
                                                                    setPeriodYear(y.value);
                                                                    setCalendarMonth(new Date(Number(y.value), parseInt(periodMonth, 10) - 1, 1));
                                                                    setIsSelectingYear(false);
                                                                }}
                                                            >
                                                                {y.label}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}
                                    </DropdownMenuSubContent>
                                </DropdownMenuSub>

                                {/* Submenu Pilih Tanggal (Calendar) */}
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger className={dateFilter === "custom" ? "bg-accent/50 font-medium cursor-pointer text-sm" : "cursor-pointer text-sm"}>
                                        <span>Pilih Tanggal</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent className="p-0 border border-border shadow-lg" alignOffset={-4}>
                                        <div
                                            onClick={(e) => e.stopPropagation()}
                                            onPointerDown={(e) => e.stopPropagation()}
                                        >
                                            <Calendar
                                                mode="single"
                                                month={calendarMonth}
                                                onMonthChange={setCalendarMonth}
                                                selected={customDate}
                                                locale={id}
                                                onSelect={(date) => {
                                                    if (date) {
                                                        setCustomDate(date);
                                                        setCalendarMonth(date);
                                                        setPeriodMonth(String(date.getMonth() + 1));
                                                        setPeriodYear(String(date.getFullYear()));
                                                        setDateFilter("custom");
                                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                                        setDropdownOpen(false);
                                                    }
                                                }}
                                            />
                                        </div>
                                    </DropdownMenuSubContent>
                                </DropdownMenuSub>

                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    {/* DocStatus Filter */}
                    <Select value={docStatusFilter} onValueChange={(val) => { setDocStatusFilter(val); setPagination((prev) => ({ ...prev, pageIndex: 0 })); }}>
                        <SelectTrigger className="w-[140px] h-9 text-sm font-medium">
                            <SelectValue placeholder="Doc Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Status</SelectItem>
                            <SelectItem value="0">Draft</SelectItem>
                            <SelectItem value="1">Submitted</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Status Tabs (Sub filter) */}
                <Tabs
                    value={statusTab}
                    onValueChange={(val) => {
                        setStatusTab(val);
                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                    }}
                    className="w-full"
                >
                    <TabsList variant="underline">
                        <TabsTrigger value="all" variant="underline">Semua</TabsTrigger>
                        <TabsTrigger value="Present" variant="underline">Hadir</TabsTrigger>
                        <TabsTrigger value="On Leave" variant="underline">Cuti / Izin</TabsTrigger>
                        <TabsTrigger value="Absent" variant="underline">Tidak Hadir</TabsTrigger>
                    </TabsList>
                </Tabs>

                <DataTableServer
                    columns={columns}
                    data={paginatedAttendance}
                    loading={tableLoading}
                    pageCount={pageCount}
                    rowCount={totalCount}
                    pagination={pagination}
                    onPaginationChange={setPagination}
                    searchColumnKey={{
                        type: "column",
                        columnKey: ["employee_name"],
                        label: ["nama karyawan..."],
                    }}
                    filter={[]}
                    toolbarClassName="py-2"
                    onFiltersChange={(f) => setFilters(f)}
                    getRowClassName={(record) => {
                        const hl = highlightParam ? highlightParam.toLowerCase().trim() : "";
                        const isMatch = Boolean(
                            highlightActive && hl && (
                                (record.name && record.name.toLowerCase() === hl) ||
                                (record.employee_name && record.employee_name.toLowerCase().includes(hl)) ||
                                (record.employee && record.employee.toLowerCase() === hl)
                            )
                        );
                        if (isMatch) {
                            return "bg-red-500/15 dark:bg-red-500/25 font-medium [&>td:first-child]:border-l-4 [&>td:first-child]:border-l-[#CD4849] hover:!bg-red-500/25 dark:hover:!bg-red-500/35 transition-all shadow-sm";
                        }

                        return "hover:bg-zinc-100/90 dark:hover:bg-zinc-800/90 transition-colors";
                    }}
                />
            </div>

            <CheckinDetailsModal
                open={detailsModalOpen}
                onOpenChange={setDetailsModalOpen}
                record={selectedRecord}
            />

            <EditAttendanceDialog
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                record={selectedEditRecord}
            />

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Batalkan Kehadiran</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin membatalkan kehadiran untuk {selectedDeleteRecord?.employee_name} pada tanggal {formatDate(selectedDeleteRecord?.attendance_date)}?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDeleteDialogOpen(false)}>Tutup</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700"
                            onClick={() => deleteMutation.mutate(selectedDeleteRecord?.name)}
                        >
                            {deleteMutation.isPending ? "Membatalkan..." : "Ya, Batalkan"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <BulkSubmitDialog open={bulkSubmitOpen} onOpenChange={setBulkSubmitOpen} />
        </div>
    );
}

// ─── Bulk Submit Dialog ──────────────────────────────────────────────
function BulkSubmitDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const queryClient = useQueryClient();
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");

    // Default range: 26th of previous month to 25th of current month
    const defaultEnd = new Date(now.getFullYear(), now.getMonth(), 25);
    const defaultStart = new Date(defaultEnd.getFullYear(), defaultEnd.getMonth() - 1, 26);

    const [fromDate, setFromDate] = useState(
        `${defaultStart.getFullYear()}-${pad(defaultStart.getMonth() + 1)}-${pad(defaultStart.getDate())}`
    );
    const [toDate, setToDate] = useState(
        `${defaultEnd.getFullYear()}-${pad(defaultEnd.getMonth() + 1)}-${pad(defaultEnd.getDate())}`
    );
    const [confirmed, setConfirmed] = useState(false);
    const [submitResult, setSubmitResult] = useState<{
        submitted_count: number;
        skipped_count: number;
        skipped_records: any[];
        failed_count: number;
        failed_records: any[];
        window_open?: boolean;
        correction_deadline?: string;
        forced?: boolean;
    } | null>(null);

    const mutation = useMutation({
        mutationFn: async () => {
            return await bulkSubmitAttendance({
                from_date: fromDate,
                to_date: toDate,
                force: 1, // Kunci periode meskipun jendela koreksi masih aktif
            });
        },
        onSuccess: (res) => {
            console.log("[BulkSubmitDialog] onSuccess res:", res);
            const data = res.data || {};
            const count = res.submitted_count;

            const rawSkipped = data.skipped_pending;
            const skippedList = Array.isArray(rawSkipped) ? rawSkipped : [];
            const skippedCount = Array.isArray(rawSkipped)
                ? rawSkipped.length
                : (typeof rawSkipped === "number" ? rawSkipped : 0);

            const rawFailed = data.failed;
            const failedList = Array.isArray(rawFailed) ? rawFailed : [];
            const failedCount = Array.isArray(rawFailed)
                ? rawFailed.length
                : (typeof rawFailed === "number" ? rawFailed : 0);

            const windowOpen = data.window_open === true || Boolean(data.correction_deadline);

            setSubmitResult({
                submitted_count: count,
                skipped_count: skippedCount,
                skipped_records: skippedList,
                failed_count: failedCount,
                failed_records: failedList,
                window_open: windowOpen,
                correction_deadline: data.correction_deadline,
                forced: data.forced,
            });

            if (count > 0) {
                let msg = `Berhasil submit ${count} data kehadiran!`;
                if (skippedCount > 0) {
                    msg += ` (${skippedCount} dilewati karena memiliki koreksi pending)`;
                }
                if (failedCount > 0) {
                    msg += ` (${failedCount} gagal)`;
                }
                toast.success(msg);
            } else {
                toast.warning("Tidak ada record Draft yang di-submit dalam rentang tanggal ini. Cek console (F12) untuk detail response BE.");
            }

            queryClient.invalidateQueries({ queryKey: ["attendance-list"] });
            setConfirmed(false);
        },
        onError: (err: Error) => {
            toast.error(err.message);
        },
    });

    const handleClose = (val: boolean) => {
        onOpenChange(val);
        if (!val) {
            setConfirmed(false);
            setSubmitResult(null);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg">
                        <Lock className="h-5 w-5 text-amber-600" />
                        Submit Kehadiran Periode
                    </DialogTitle>
                    <DialogDescription>
                        Kunci permanen data kehadiran dalam rentang periode (docstatus = 1).
                    </DialogDescription>
                </DialogHeader>

                {submitResult ? (
                    <div className="py-4 space-y-4">
                        <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                            <div className="flex items-center gap-2 font-semibold text-base mb-1">
                                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                Submit Periode Berhasil!
                            </div>
                            <p className="text-sm">
                                Sebanyak <strong>{submitResult.submitted_count}</strong> record kehadiran telah berhasil di-submit dan dikunci.
                            </p>
                        </div>

                        {submitResult.skipped_count > 0 ? (
                            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
                                <p>
                                    <strong>{submitResult.skipped_count}</strong> record dilewati karena masih memiliki permohonan koreksi yang berstatus pending:
                                </p>
                                {submitResult.skipped_records.length > 0 && (
                                    <div className="max-h-28 overflow-y-auto bg-white/70 dark:bg-zinc-900/60 rounded p-1.5 border border-amber-200/60 dark:border-amber-800/60 text-[11px] font-mono space-y-0.5">
                                        {submitResult.skipped_records.map((r: any, idx: number) => {
                                            const empText = typeof r === "object" ? (r.employee_name || r.employee || r.name) : String(r);
                                            const dateText = typeof r === "object" ? (r.attendance_date || r.date || "") : "";
                                            return (
                                                <div key={idx} className="truncate">
                                                    • {empText} {dateText ? `(${dateText})` : ""}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        ) : null}

                        {submitResult.failed_count > 0 ? (
                            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 text-xs space-y-1.5">
                                <p>
                                    <strong>{submitResult.failed_count}</strong> record gagal di-submit.
                                </p>
                                {submitResult.failed_records.length > 0 && (
                                    <div className="max-h-28 overflow-y-auto bg-white/70 dark:bg-zinc-900/60 rounded p-1.5 border border-red-200/60 dark:border-red-800/60 text-[11px] font-mono space-y-0.5">
                                        {submitResult.failed_records.map((r: any, idx: number) => (
                                            <div key={idx} className="truncate">
                                                • {typeof r === "object" ? (r.employee_name || r.employee || r.name || JSON.stringify(r)) : String(r)}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : null}

                        {(submitResult.window_open || submitResult.forced) ? (
                            <div className="p-3.5 rounded-lg bg-amber-100/70 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs space-y-1">
                                <div className="font-semibold flex items-center gap-1.5 text-amber-900 dark:text-amber-100">
                                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                                    Peringatan Jendela Koreksi
                                </div>
                                <p>
                                    Jendela koreksi periode ini aktif {submitResult.correction_deadline ? <>sampai batas <strong>{submitResult.correction_deadline}</strong></> : ""}. Karena periode ini telah di-submit, karyawan <strong>tidak dapat lagi mengajukan koreksi kehadiran</strong> untuk tanggal-tanggal yang telah terkunci ini.
                                </p>
                            </div>
                        ) : null}

                        <DialogFooter className="mt-4">
                            <Button onClick={() => handleClose(false)} className="bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900">
                                Selesai
                            </Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <div className="py-4 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Dari Tanggal</Label>
                                <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label>Sampai Tanggal</Label>
                                <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                            </div>
                        </div>

                        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 flex items-start gap-2.5">
                            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <div className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
                                <p className="font-semibold text-sm">Perhatian Penting:</p>
                                <p>
                                    1. Data kehadiran yang telah di-submit (<code>docstatus = 1</code>) akan <strong>terkunci secara permanen</strong> dan hanya bisa diubah melalui mekanisme koreksi.
                                </p>
                                <p>
                                    2. Jika rentang tanggal ini masih dalam jendela koreksi aktif, submit ini akan menyebabkan karyawan tidak dapat mengajukan koreksi lagi untuk tanggal yang terkunci.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <input
                                type="checkbox"
                                id="confirm-bulk-submit"
                                checked={confirmed}
                                onChange={(e) => setConfirmed(e.target.checked)}
                                className="rounded border-gray-300 h-4 w-4 text-red-600 focus:ring-red-500 cursor-pointer"
                            />
                            <Label htmlFor="confirm-bulk-submit" className="text-xs cursor-pointer select-none font-medium">
                                Saya yakin ingin men-submit data kehadiran periode ini
                            </Label>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button variant="outline" onClick={() => handleClose(false)}>Batal</Button>
                            <Button
                                disabled={!confirmed || mutation.isPending || !fromDate || !toDate}
                                onClick={() => mutation.mutate()}
                                className="bg-red-600 hover:bg-red-700 text-white gap-1.5"
                            >
                                <Lock className="h-4 w-4" />
                                {mutation.isPending ? "Memproses..." : "Yakin & Submit Data"}
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}