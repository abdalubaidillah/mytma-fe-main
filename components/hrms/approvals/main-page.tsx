"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
    Search, 
    Filter,
    FileText,
    Check,
    X,
    Clock
} from "lucide-react";

import { fetchApprovalInbox, processApproval, fetchLeaveBalance, fetchLeaveAllocations, fetchLeaveApplications, fetchLeaveApplicationDetail, fetchAttendanceDetail } from "@/lib/api-hrms";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import useProfile from "@/hooks/zustand/use-profile";

const TYPE_MAPPING: Record<string, { label: string, colorClass: string, textClass: string }> = {
    leave: { label: "Cuti", colorClass: "bg-fuchsia-500", textClass: "text-fuchsia-500" },
    attendance_request: { label: "Kehadiran", colorClass: "bg-green-500", textClass: "text-green-500" },
    travel: { label: "Perjalanan Dinas", colorClass: "bg-blue-400", textClass: "text-blue-400" },
    expense: { label: "Pengeluaran", colorClass: "bg-violet-500", textClass: "text-violet-500" },
    employee: { label: "Karyawan", colorClass: "bg-blue-600", textClass: "text-blue-600" },
    payroll: { label: "Penggajian", colorClass: "bg-yellow-500", textClass: "text-yellow-500" },
};

const getInitials = (name: string) => {
    return name ? name.charAt(0).toUpperCase() : "U";
};

const getAvatarColor = (name: string) => {
    const colors = ["bg-blue-500", "bg-yellow-500", "bg-green-500", "bg-purple-500", "bg-pink-500"];
    const charCode = name ? name.charCodeAt(0) : 0;
    return colors[charCode % colors.length];
};

const getDisplayType = (item: any) => {
    if (item.leave_type) return item.leave_type;
    if (!item.summary) return "-";
    
    if (item.category === "attendance_request" && item.summary.includes(" - ")) {
        return item.summary.split(" - ")[0];
    }
    
    if (item.category === "leave" && item.summary.includes(" (")) {
        return item.summary.split(" (")[0];
    }
    
    return item.summary;
};

const getDisplayDate = (item: any) => {
    if (!item.summary) return "-";
    
    if (item.category === "attendance_request" && item.summary.includes(" - ")) {
        return item.summary.split(" - ").slice(1).join(" - ");
    }
    
    if (item.category === "leave" && item.summary.includes(" (") && item.summary.endsWith(")")) {
        const parts = item.summary.split(" (");
        const datePart = parts[parts.length - 1];
        return datePart.substring(0, datePart.length - 1);
    }
    
    return item.summary;
};

const parseDateSafe = (dateStr: string) => {
    if (!dateStr) return null;
    if (dateStr.includes("-")) {
        const parts = dateStr.split("-");
        if (parts.length === 3) {
            if (parts[0].length === 4) {
                const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
                if (!isNaN(d.getTime())) return d;
            } else if (parts[2].length === 4) {
                const d = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
                if (!isNaN(d.getTime())) return d;
            }
        }
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
};

const formatFullDate = (dateVal: string | Date) => {
    const d = dateVal instanceof Date ? dateVal : parseDateSafe(dateVal);
    if (!d) return typeof dateVal === 'string' ? dateVal : '-';
    return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const formatTimeOnly = (timeStr?: string | null) => {
    if (!timeStr) return "-";
    if (timeStr.includes(" ")) {
        const parts = timeStr.split(" ")[1]?.split(":");
        if (parts && parts.length >= 2) return `${parts[0]}:${parts[1]}`;
    }
    if (timeStr.includes(":")) {
        const parts = timeStr.split(":");
        return `${parts[0]}:${parts[1]}`;
    }
    return timeStr;
};

const getFormattedLeaveDate = (item: any) => {
    let startStr = item.from_date;
    let endStr = item.to_date;
    let totalDays = Number(item.total_leave_days) || 0;

    if (!startStr) {
        const dates = getDisplayDate(item);
        if (dates && dates !== "-") {
            const parts = dates.split(" - ");
            if (parts.length === 2) {
                startStr = parts[0];
                endStr = parts[1];
            } else if (parts.length === 1) {
                startStr = parts[0];
                endStr = parts[0];
            }
        }
    }

    if (!startStr) return "-";

    const s = parseDateSafe(startStr);
    const e = parseDateSafe(endStr || startStr);

    if (!s || !e) {
        return `${formatFullDate(startStr)} (${totalDays || 1} Hari)`;
    }

    const workingDays: Date[] = [];
    const current = new Date(s);
    while (current <= e) {
        const day = current.getDay();
        if (day !== 0 && day !== 6) {
            workingDays.push(new Date(current));
        }
        current.setDate(current.getDate() + 1);
    }

    const calculatedDays = workingDays.length || 1;
    const finalDays = totalDays > 0 ? totalDays : calculatedDays;

    if (workingDays.length === 0) {
        return `${formatFullDate(startStr)} (${finalDays} Hari)`;
    }

    if (workingDays.length === 1) {
        return `${formatFullDate(workingDays[0])} (${finalDays} Hari)`;
    }

    let hasGap = false;
    for (let i = 0; i < workingDays.length - 1; i++) {
        const diff = Math.round((workingDays[i + 1].getTime() - workingDays[i].getTime()) / (1000 * 60 * 60 * 24));
        if (diff > 1) {
            hasGap = true;
            break;
        }
    }

    // Point 11: jika terpotong libur/weekend, sebutkan tanggalnya saja
    if (hasGap) {
        const sameMonthYear = workingDays.every(
            (d) => d.getMonth() === workingDays[0].getMonth() && d.getFullYear() === workingDays[0].getFullYear()
        );
        if (sameMonthYear) {
            const monthYear = workingDays[0].toLocaleDateString("id-ID", { month: "long", year: "numeric" });
            const dayNumbers = workingDays.map((d) => d.getDate()).join(", ");
            return `${dayNumbers} ${monthYear} (${finalDays} Hari)`;
        } else {
            const dayList = workingDays.map((d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" })).join(", ");
            const yearStr = workingDays[workingDays.length - 1].getFullYear();
            return `${dayList} ${yearStr} (${finalDays} Hari)`;
        }
    }

    const formattedStart = formatFullDate(workingDays[0]);
    const formattedEnd = formatFullDate(workingDays[workingDays.length - 1]);
    return `${formattedStart} - ${formattedEnd} (${finalDays} Hari)`;
};

const getLeaveBreakdownDays = (item: any): string[] => {
    let startStr = item.from_date;
    let endStr = item.to_date;

    if (!startStr) {
        const dates = getDisplayDate(item);
        if (dates && dates !== "-") {
            const parts = dates.split(" - ");
            if (parts.length === 2) {
                startStr = parts[0];
                endStr = parts[1];
            } else if (parts.length === 1) {
                startStr = parts[0];
                endStr = parts[0];
            }
        }
    }

    if (!startStr) return [];

    const s = parseDateSafe(startStr);
    const e = parseDateSafe(endStr || startStr);
    if (!s || !e) return [];

    const days: string[] = [];
    const current = new Date(s);
    while (current <= e) {
        const day = current.getDay();
        // Exclude Saturday (6) and Sunday (0)
        if (day !== 0 && day !== 6) {
            days.push(current.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
        }
        current.setDate(current.getDate() + 1);
    }
    return days;
};

export default function ApprovalsPage() {
    const queryClient = useQueryClient();
    const { profile } = useProfile();
    const currentActorName = profile?.full_name || profile?.first_name || "Penyetuju";
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedModules, setSelectedModules] = useState<string[]>([]);
    
    const [statusTab, setStatusTab] = useState<string>("pending");
    
    const [selectedItem, setSelectedItem] = useState<any | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [comment, setComment] = useState("");

    // Fetch unified inbox
    const { data: inboxData, isLoading } = useQuery({
        queryKey: ["approvals-inbox", statusTab],
        queryFn: () => fetchApprovalInbox({ status: statusTab, limit: 100 }),
    });

    // Fetch leave balance for selected employee using application date
    const leaveDate = selectedItem?.from_date || selectedItem?.to_date || undefined;
    const { data: employeeLeaveBalance } = useQuery({
        queryKey: ["employee-leave-balance", selectedItem?.employee, leaveDate?.slice(0, 4)],
        queryFn: () => fetchLeaveBalance(selectedItem!.employee, leaveDate),
        enabled: !!selectedItem?.employee && selectedItem?.category === "leave",
    });

    // Fetch allocations for selected employee to ensure accurate quota tracking
    const { data: employeeAllocations } = useQuery({
        queryKey: ["employee-allocations", selectedItem?.employee],
        queryFn: () => fetchLeaveAllocations({ employee_id: selectedItem!.employee, limit: 100 }),
        enabled: !!selectedItem?.employee && selectedItem?.category === "leave",
    });

    // Fetch applications for selected employee to compute accurate usage
    const { data: employeeLeaveApps } = useQuery({
        queryKey: ["employee-leave-apps-approval", selectedItem?.employee],
        queryFn: () => fetchLeaveApplications({ employee: selectedItem!.employee, pageSize: 100 }),
        enabled: !!selectedItem?.employee && selectedItem?.category === "leave",
    });

    // Fetch full document detail (with exact creation timestamp including hour and minute from Frappe Desk)
    const { data: docDetail } = useQuery({
        queryKey: ["approval-doc-detail", selectedItem?.category, selectedItem?.name],
        queryFn: async () => {
            if (!selectedItem?.name) return null;
            if (selectedItem.category === "leave") {
                return await fetchLeaveApplicationDetail(selectedItem.name);
            }
            if (selectedItem.category === "attendance_request") {
                return await fetchAttendanceDetail(selectedItem.name);
            }
            try {
                const doctypeMap: Record<string, string> = {
                    expense: "Expense Claim",
                    travel: "Travel Request",
                    payroll: "Salary Slip",
                };
                const dt = doctypeMap[selectedItem.category] || selectedItem.category;
                const res = await fetch(`${BASE}/api/api/resource/${encodeURIComponent(dt)}/${encodeURIComponent(selectedItem.name)}`);
                if (res.ok) {
                    const json = await res.json();
                    return json.data || null;
                }
            } catch {}
            return null;
        },
        enabled: !!selectedItem?.name && isDialogOpen,
    });

    const leaveStats = useMemo(() => {
        if (!selectedItem || selectedItem.category !== "leave") return null;

        const currentLeaveType = (selectedItem.leave_type || getDisplayType(selectedItem) || "").trim();
        const leaveYear = selectedItem.from_date ? selectedItem.from_date.slice(0, 4) : String(new Date().getFullYear());

        // 1. Check allocations
        const allocations = (employeeAllocations?.data || []).filter((a: any) => {
            if (a.employee && a.employee !== selectedItem.employee) return false;
            const matchType = a.leave_type?.toLowerCase() === currentLeaveType.toLowerCase();
            const fromYear = a.from_date ? a.from_date.slice(0, 4) : "";
            const toYear = a.to_date ? a.to_date.slice(0, 4) : "";
            const matchYear = !fromYear || fromYear === leaveYear || toYear === leaveYear ||
                (fromYear && toYear && Number(fromYear) <= Number(leaveYear) && Number(toYear) >= Number(leaveYear));
            return matchType && matchYear;
        });
        const totalAllocatedFromTable = allocations.reduce((sum: number, a: any) => sum + (Number(a.new_leaves_allocated ?? a.total_leaves_allocated) || 0), 0);

        // 2. Check server balances
        const balances = employeeLeaveBalance?.balances || [];
        const matched = balances.find((b: any) => 
            b.leave_type?.toLowerCase() === currentLeaveType.toLowerCase()
        ) || balances.find((b: any) =>
            b.leave_type?.toLowerCase().includes(currentLeaveType.toLowerCase()) ||
            currentLeaveType.toLowerCase().includes(b.leave_type?.toLowerCase())
        );

        // 3. Total Hak Cuti
        let totalAllocatedNumber: number | null = null;
        if (totalAllocatedFromTable > 0) {
            totalAllocatedNumber = totalAllocatedFromTable;
        } else if (matched && typeof matched.allocated === 'number' && matched.allocated > 0) {
            totalAllocatedNumber = matched.allocated;
        } else if (selectedItem.total_leaves && !isNaN(Number(selectedItem.total_leaves))) {
            totalAllocatedNumber = Number(selectedItem.total_leaves);
        }

        // 4. Terpakai & Menunggu (dihitung presisi dari daftar pengajuan aktual & status lokal dialog)
        const apps = (employeeLeaveApps?.data || []).filter((app: any) =>
            (app.leave_type || "").toLowerCase() === currentLeaveType.toLowerCase() &&
            (!app.from_date || app.from_date.startsWith(leaveYear))
        );

        const currentItemDays = Number(selectedItem.total_leave_days) || 1;
        const isCurrentApproved = selectedItem.localStatus === "approved" || selectedItem.status?.toLowerCase() === "approved" || selectedItem.status?.toLowerCase() === "disetujui";
        const isCurrentRejected = selectedItem.localStatus === "rejected" || selectedItem.status?.toLowerCase() === "rejected" || selectedItem.status?.toLowerCase() === "ditolak";
        const isCurrentPending = !isCurrentApproved && !isCurrentRejected;

        // Pengajuan disetujui
        let approvedDays = apps
            .filter((app: any) =>
                app.name !== selectedItem.name &&
                (app.status?.toLowerCase() === "approved" || app.status?.toLowerCase() === "disetujui" || app.docstatus === 1)
            )
            .reduce((sum: number, app: any) => sum + (Number(app.total_leave_days) || 1), 0);

        if (isCurrentApproved) {
            approvedDays += currentItemDays;
        } else if (!employeeLeaveApps?.data && matched && typeof matched.used === 'number') {
            approvedDays = matched.used;
        }

        // Pengajuan menunggu
        let pendingDays = apps
            .filter((app: any) =>
                app.name !== selectedItem.name &&
                (app.status?.toLowerCase() === "open" || app.status?.toLowerCase() === "pending" || app.status?.toLowerCase() === "menunggu" || (!app.status && app.docstatus === 0))
            )
            .reduce((sum: number, app: any) => sum + (Number(app.total_leave_days) || 1), 0);

        if (isCurrentPending) {
            pendingDays += currentItemDays;
        }

        const totalUsedWithPending = approvedDays + pendingDays;

        // 5. Sisa Cuti
        let remainingNumber: number | null = null;
        if (totalAllocatedNumber !== null) {
            remainingNumber = Math.max(0, totalAllocatedNumber - totalUsedWithPending);
        } else if (matched && typeof matched.balance === 'number') {
            remainingNumber = Math.max(0, matched.balance - pendingDays);
        } else if (selectedItem.remaining_leaves && !isNaN(Number(selectedItem.remaining_leaves))) {
            remainingNumber = Math.max(0, Number(selectedItem.remaining_leaves) - pendingDays);
        }

        const totalHakCuti = totalAllocatedNumber !== null ? `${totalAllocatedNumber} Hari` : (selectedItem.total_leaves ? `${selectedItem.total_leaves} Hari` : "-");
        
        let terpakai = "0 Hari";
        if (approvedDays > 0 && pendingDays > 0) {
            terpakai = `${totalUsedWithPending} Hari (${approvedDays} Disetujui + ${pendingDays} Menunggu)`;
        } else if (approvedDays > 0) {
            terpakai = `${approvedDays} Hari`;
        } else if (pendingDays > 0) {
            terpakai = `${pendingDays} Hari (${pendingDays} Menunggu)`;
        }

        const sisaCuti = remainingNumber !== null ? `${remainingNumber} Hari` : (selectedItem.remaining_leaves ? `${selectedItem.remaining_leaves} Hari` : "-");

        return {
            totalHakCuti,
            terpakai,
            sisaCuti
        };
    }, [selectedItem, employeeLeaveBalance, employeeAllocations, employeeLeaveApps]);

    const historyInfo = useMemo(() => {
        if (!selectedItem) return { relativeText: "-", dateFormatted: "-", timeFormatted: "-", fullTimestamp: "-", employeeName: "" };

        // Prioritaskan creation dari document detail (membawa timestamp riil server dengan jam/menit) lalu submitted_at/submitted_on
        const rawTimestamp = (
            docDetail?.creation ||
            docDetail?.submitted_at ||
            selectedItem.creation ||
            selectedItem.submitted_at ||
            selectedItem.submitted_on ||
            ""
        ).trim();

        if (!rawTimestamp) {
            return {
                relativeText: "Hari ini",
                dateFormatted: "-",
                timeFormatted: "-",
                fullTimestamp: "-",
                employeeName: selectedItem.employee_name || "Karyawan"
            };
        }

        const parts = rawTimestamp.split(/[T ]/);
        const datePart = parts[0]; // YYYY-MM-DD
        const timePart = parts.length > 1 ? parts[1].split(".")[0] : ""; // HH:mm:ss atau kosong

        // Format tanggal Indonesia
        let dateFormatted = datePart;
        try {
            const dSegments = datePart.split("-");
            if (dSegments.length === 3) {
                const year = Number(dSegments[0]);
                const monthIdx = Number(dSegments[1]) - 1;
                const day = Number(dSegments[2]);
                const dObj = new Date(year, monthIdx, day);
                dateFormatted = dObj.toLocaleDateString("id-ID", {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                });
            }
        } catch {
            dateFormatted = datePart;
        }

        const hasTime = !!timePart && timePart.includes(":");
        const timeFormatted = hasTime ? `${timePart.slice(0, 5)} WIB` : "-";
        const fullTimestamp = hasTime ? `${dateFormatted}, ${timePart.slice(0, 5)} WIB` : dateFormatted;

        // Relative day calculation
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

        let relativeText: string;
        if (datePart === todayStr) {
            relativeText = "Hari ini";
        } else {
            try {
                const nowMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                const [y, m, d] = datePart.split("-").map(Number);
                const targetMs = new Date(y, m - 1, d).getTime();
                const diffDays = Math.floor((nowMs - targetMs) / (1000 * 60 * 60 * 24));
                if (diffDays === 1) relativeText = "Kemarin";
                else if (diffDays > 1 && diffDays <= 7) relativeText = `${diffDays} hari yang lalu`;
                else relativeText = fullTimestamp;
            } catch {
                relativeText = fullTimestamp;
            }
        }

        return {
            relativeText,
            dateFormatted,
            timeFormatted,
            fullTimestamp,
            employeeName: selectedItem.employee_name || "Karyawan"
        };
    }, [selectedItem, docDetail]);

    const processMutation = useMutation({
        mutationFn: ({ category, name, action, remarks }: { category: "leave"|"attendance_request", name: string, action: "approve" | "reject", remarks?: string }) => 
            processApproval({ category, name, action, remarks }),
        onSuccess: (data, variables) => {
            toast.success(`Pengajuan berhasil di-${variables.action === "approve" ? "setujui" : "tolak"}`);
            queryClient.invalidateQueries({ queryKey: ["approvals-inbox"] });
            queryClient.invalidateQueries({ queryKey: ["employee-leave-balance"] });
            queryClient.invalidateQueries({ queryKey: ["employee-allocations"] });
            queryClient.invalidateQueries({ queryKey: ["employee-leave-apps-approval"] });
            queryClient.invalidateQueries({ queryKey: ["leave-list"] });
            queryClient.invalidateQueries({ queryKey: ["leave-count"] });
            queryClient.invalidateQueries({ queryKey: ["leave-all-for-charts"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
            queryClient.invalidateQueries({ queryKey: ["employee-detail"] });
            queryClient.invalidateQueries({ queryKey: ["leave-stats"] });
            queryClient.invalidateQueries({ queryKey: ["leave-applications-recent"] });
            queryClient.invalidateQueries({ queryKey: ["report-recent-leaves"] });
            queryClient.invalidateQueries({ queryKey: ["report-pending-approvals"] });
            
            const now = new Date();
            const formattedDate = `${now.getDate()} ${now.toLocaleString('id-ID', { month: 'short', year: 'numeric' })}`;
            const formattedTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
            
            setSelectedItem((prev: any) => ({
                ...prev,
                localStatus: variables.action === "approve" ? "Disetujui" : "Ditolak",
                localActionBy: currentActorName,
                localDate: formattedDate,
                localTime: formattedTime,
                localComment: comment
            }));
        },
        onError: (error: Error) => {
            toast.error(`Gagal memproses: ${error.message}`);
        },
    });

    const fetchedItems = inboxData?.items || [];
    const items = fetchedItems;

    // Extract available modules from data for filter
    const availableModules = useMemo(() => {
        const modules = new Set(items.map(item => item.category));
        return Array.from(modules);
    }, [items]);

    const filteredAndSortedItems = useMemo(() => {
        let result = [...items];

        // Filter by search
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            result = result.filter(item => 
                item.employee_name.toLowerCase().includes(query) ||
                item.employee.toLowerCase().includes(query)
            );
        }

        // Filter by selected modules
        if (selectedModules.length > 0) {
            result = result.filter(item => selectedModules.includes(item.category));
        }

        // Sort by submitted_on descending (newest first)
        result.sort((a, b) => {
            const dateA = new Date(a.submitted_on).getTime();
            const dateB = new Date(b.submitted_on).getTime();
            return dateB - dateA;
        });

        return result;
    }, [items, searchQuery, selectedModules]);

    const toggleModuleFilter = (mod: string) => {
        setSelectedModules(prev => 
            prev.includes(mod) ? prev.filter(m => m !== mod) : [...prev, mod]
        );
    };

    const handleActionClick = (item: any) => {
        setSelectedItem(item);
        setComment("");
        setIsDialogOpen(true);
    };

    const handleProcess = (action: "approve" | "reject") => {
        if (!selectedItem) return;
        if (action === "reject" && !comment.trim()) {
            toast.error("Alasan penolakan harus diisi!");
            return;
        }
        processMutation.mutate({
            category: selectedItem.category as "leave"|"attendance_request",
            name: selectedItem.name,
            action,
            remarks: comment
        });
    };

    return (
        <div className="space-y-6 pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
                        Pusat Persetujuan
                    </h1>
                    <p className="text-slate-500 dark:text-zinc-400 text-sm mt-1">
                        Satu kotak masuk terpadu untuk semua persetujuan dokumen HR
                    </p>
                </div>
            </div>

            <Tabs defaultValue="pending" value={statusTab} onValueChange={setStatusTab} className="w-full">
                <TabsList className="mb-4">
                    <TabsTrigger value="pending">Menunggu</TabsTrigger>
                    <TabsTrigger value="approved">Disetujui</TabsTrigger>
                    <TabsTrigger value="rejected">Ditolak</TabsTrigger>
                    <TabsTrigger value="all">Semua</TabsTrigger>
                </TabsList>

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm overflow-hidden">
                {/* Toolbar */}
                <div className="flex items-center p-4 border-b border-slate-100 dark:border-zinc-800/50 gap-2">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Cari Karyawan..."
                            className="pl-9 bg-slate-50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800 focus-visible:ring-1 focus-visible:ring-slate-300"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="icon" className="text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-zinc-800">
                                <Filter className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            {availableModules.length === 0 ? (
                                <div className="p-2 text-sm text-slate-500 dark:text-zinc-400 text-center">Tidak ada modul</div>
                            ) : (
                                availableModules.map(mod => {
                                    const mapInfo = TYPE_MAPPING[mod] || { label: mod, colorClass: "bg-slate-50 dark:bg-zinc-900/500", textClass: "text-slate-500 dark:text-zinc-400" };
                                    return (
                                        <DropdownMenuCheckboxItem
                                            key={mod}
                                            checked={selectedModules.includes(mod)}
                                            onCheckedChange={() => toggleModuleFilter(mod)}
                                        >
                                            <div className="flex items-center gap-2">
                                                <div className={`h-1.5 w-1.5 rounded-full ${mapInfo.colorClass}`}></div>
                                                <span>{mapInfo.label}</span>
                                            </div>
                                        </DropdownMenuCheckboxItem>
                                    );
                                })
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Table */}
                <Table>
                    <TableHeader className="bg-slate-50 dark:bg-zinc-900/50">
                        <TableRow>
                            <TableHead className="font-semibold text-slate-900 dark:text-zinc-50">Nama</TableHead>
                            <TableHead className="font-semibold text-slate-900 dark:text-zinc-50">Tanggal Pengajuan</TableHead>
                            <TableHead className="font-semibold text-slate-900 dark:text-zinc-50">Tipe</TableHead>
                            <TableHead className="font-semibold text-slate-900 dark:text-zinc-50">Status</TableHead>
                            <TableHead className="font-semibold text-slate-900 dark:text-zinc-50 w-[100px] text-center">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-10 w-48" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                    <TableCell className="text-center"><Skeleton className="h-8 w-8 mx-auto rounded-md" /></TableCell>
                                </TableRow>
                            ))
                        ) : filteredAndSortedItems.length > 0 ? (
                            filteredAndSortedItems.map((item, index) => {
                                const typeInfo = TYPE_MAPPING[item.category] || { label: item.category, colorClass: "bg-slate-50 dark:bg-zinc-900/500", textClass: "text-slate-500 dark:text-zinc-400" };
                                const dateFormatted = item.submitted_on ? item.submitted_on.split(" ")[0].split("-").reverse().join("-") : "-"; // Simple DD-MM-YYYY
                                
                                return (
                                    <TableRow 
                                        key={`${item.category}-${item.name}-${index}`} 
                                        className="hover:bg-slate-50 dark:hover:bg-zinc-800/50 cursor-pointer"
                                        onClick={() => handleActionClick(item)}
                                    >
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <Avatar className={`h-9 w-9 text-white ${getAvatarColor(item.employee_name)}`}>
                                                    <AvatarFallback className="bg-transparent">{getInitials(item.employee_name)}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-slate-900 dark:text-zinc-50">{item.employee_name}</span>
                                                    <span className="text-xs text-slate-500 dark:text-zinc-400">{item.employee}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-slate-600 dark:text-zinc-300">
                                            {dateFormatted}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className={`h-1.5 w-1.5 rounded-full ${typeInfo.colorClass}`}></div>
                                                <span className={`text-sm font-medium ${typeInfo.textClass}`}>{typeInfo.label}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                                                item.status === "Approved" ? "bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/30 dark:text-green-400 dark:ring-green-900/50" :
                                                item.status === "Rejected" ? "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/30 dark:text-red-400 dark:ring-red-900/50" :
                                                "bg-yellow-50 text-yellow-700 ring-yellow-600/20 dark:bg-yellow-900/30 dark:text-yellow-400 dark:ring-yellow-900/50"
                                            }`}>
                                                {item.status === "Approved" ? "Disetujui" : item.status === "Rejected" ? "Ditolak" : "Menunggu"}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="text-slate-400 hover:text-slate-700 dark:text-zinc-200"
                                                onClick={() => handleActionClick(item)}
                                            >
                                                <FileText className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="h-48 text-center">
                                    <div className="flex flex-col items-center justify-center text-slate-500 dark:text-zinc-400">
                                        <Check className="h-10 w-10 text-slate-300 mb-2" />
                                        <p>Tidak ada pengajuan yang perlu disetujui</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            </Tabs>

            {/* Action Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent 
                    showCloseButton={false}
                    className="sm:max-w-[480px] p-0 overflow-hidden rounded-2xl border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 gap-0 shadow-lg"
                >
                    <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-200 dark:border-zinc-800">
                        <DialogTitle className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                            Detail Permintaan Persetujuan
                        </DialogTitle>
                        <DialogClose className="rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none cursor-pointer">
                            <X className="h-5 w-5 text-slate-800 dark:text-zinc-200" />
                            <span className="sr-only">Close</span>
                        </DialogClose>
                    </div>
                    <DialogDescription className="sr-only">
                        Detail informasi permohonan persetujuan karyawan
                    </DialogDescription>
                    
                    {selectedItem && (
                        <div className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
                            {/* Employee Info */}
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 mb-3">Informasi Karyawan</p>
                                <div className="flex items-center gap-3.5">
                                    <Avatar className={`h-11 w-11 text-white text-base font-semibold ${getAvatarColor(selectedItem.employee_name)}`}>
                                        <AvatarFallback className="bg-transparent">{getInitials(selectedItem.employee_name)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex flex-col">
                                        <span className="font-bold text-base text-slate-900 dark:text-zinc-50 leading-tight">
                                            {selectedItem.employee_name}
                                        </span>
                                        <div className="flex items-center gap-1.5 mt-0.5 text-sm text-slate-500 dark:text-zinc-400 flex-wrap">
                                            <span>{selectedItem.employee || selectedItem.name}</span>
                                            {selectedItem.designation && (
                                                <>
                                                    <span className="text-slate-300 dark:text-zinc-600">·</span>
                                                    <span>{selectedItem.designation}</span>
                                                </>
                                            )}
                                            {selectedItem.department && (
                                                <>
                                                    <span className="text-slate-300 dark:text-zinc-600">·</span>
                                                    <span>{selectedItem.department}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Grid Info: Jenis Cuti & Status */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                                        {selectedItem.category === "leave" ? "Jenis Cuti" : "Jenis Permintaan"}
                                    </p>
                                    <p className="text-base text-slate-900 dark:text-zinc-100 font-normal">
                                        {selectedItem.category === "leave" 
                                            ? (selectedItem.leave_type || getDisplayType(selectedItem) || "-")
                                            : (TYPE_MAPPING[selectedItem.category]?.label || selectedItem.category)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-1">Status Saat ini</p>
                                    <div className="pt-0.5">
                                        <span className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-medium ${
                                            (selectedItem.localStatus === "Disetujui" || (!selectedItem.localStatus && selectedItem.status === "Approved")) ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                                            (selectedItem.localStatus === "Ditolak" || (!selectedItem.localStatus && selectedItem.status === "Rejected")) ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                                            "bg-[#FFF6D8] text-[#936603] dark:bg-amber-950/40 dark:text-amber-300"
                                        }`}>
                                            {selectedItem.localStatus || (selectedItem.status === "Approved" ? "Disetujui" : selectedItem.status === "Rejected" ? "Ditolak" : "Menunggu")}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Tanggal Cuti */}
                            {selectedItem.category === "leave" ? (
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-1">Tanggal Cuti</p>
                                    <p className="text-base text-slate-900 dark:text-zinc-100 font-normal leading-relaxed">
                                        {getFormattedLeaveDate(selectedItem)}
                                    </p>
                                    {(() => {
                                        const days = getLeaveBreakdownDays(selectedItem);
                                        if (days.length <= 1) return null;
                                        return (
                                            <div className="mt-2 space-y-0.5">
                                                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">Rincian Hari Kerja:</p>
                                                <div className="max-h-[120px] overflow-y-auto space-y-0.5 pr-1">
                                                    {days.map((day, idx) => (
                                                        <p key={idx} className="text-xs text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                                                            <span className="h-1 w-1 rounded-full bg-slate-400 dark:bg-zinc-500 shrink-0" />
                                                            {day}
                                                        </p>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            ) : (
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-1">Waktu/Tanggal</p>
                                    <p className="text-base text-slate-900 dark:text-zinc-100 font-normal">
                                        {getDisplayDate(selectedItem)}
                                    </p>
                                </div>
                            )}

                            {/* 3 Stat Columns for Leave Hak Cuti (Synchronized & Menunggu Removed) */}
                            {selectedItem.category === "leave" && (
                                <div className="grid grid-cols-3 gap-2 sm:gap-4 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/80">
                                    <div>
                                        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Total Hak Cuti</p>
                                        <p className="text-base text-zinc-900 dark:text-zinc-100 font-semibold mt-1">{leaveStats?.totalHakCuti}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Terpakai</p>
                                        <p className="text-base text-zinc-900 dark:text-zinc-100 font-semibold mt-1">{leaveStats?.terpakai}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Sisa Cuti</p>
                                        <p className="text-base text-emerald-600 dark:text-emerald-400 font-semibold mt-1">{leaveStats?.sisaCuti}</p>
                                    </div>
                                </div>
                            )}

                            {/* Detail for Other Categories */}
                            {selectedItem.category === "travel" && (
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-2">Detail Perjalanan</p>
                                    <div className="grid grid-cols-3 gap-y-2 text-sm bg-slate-50 dark:bg-zinc-900/50 p-3 rounded-lg">
                                        <span className="text-slate-500 dark:text-zinc-400">Tujuan</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.destination || "-"}</span>
                                        <span className="text-slate-500 dark:text-zinc-400">Departure</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.departure_date || selectedItem.from_date || "-"}</span>
                                        <span className="text-slate-500 dark:text-zinc-400">Arrival</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.arrival_date || selectedItem.to_date || "-"}</span>
                                        <span className="text-slate-500 dark:text-zinc-400">Estimated Cost</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.estimated_cost ? `Rp ${Number(selectedItem.estimated_cost).toLocaleString('id-ID')}` : "-"}</span>
                                    </div>
                                </div>
                            )}

                            {selectedItem.category === "payroll" && (
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-2">Ringkasan Data Penggajian</p>
                                    <div className="flex flex-col gap-1 text-sm bg-slate-50 dark:bg-zinc-900/50 p-3 rounded-lg">
                                        <div className="flex">
                                            <span className="text-slate-500 dark:text-zinc-400 w-32">Total Employees</span>
                                            <span className="font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.total_employees || "-"}</span>
                                        </div>
                                        <div className="flex">
                                            <span className="text-slate-500 dark:text-zinc-400 w-32">Gross Salary</span>
                                            <span className="font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.gross_salary ? `Rp ${Number(selectedItem.gross_salary).toLocaleString('id-ID')}` : "-"}</span>
                                        </div>
                                        <div className="flex">
                                            <span className="text-slate-500 dark:text-zinc-400 w-32">Net Salary</span>
                                            <span className="font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.net_salary ? `Rp ${Number(selectedItem.net_salary).toLocaleString('id-ID')}` : "-"}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {selectedItem.category === "expense" && (
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-2">Detail Pengeluaran</p>
                                    <div className="grid grid-cols-3 gap-y-2 text-sm bg-slate-50 dark:bg-zinc-900/50 p-3 rounded-lg">
                                        <span className="text-slate-500 dark:text-zinc-400">Tanggal</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.expense_date || "-"}</span>
                                        <span className="text-slate-500 dark:text-zinc-400">Kategori</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.expense_category || "-"}</span>
                                        <span className="text-slate-500 dark:text-zinc-400">Total Biaya</span>
                                        <span className="col-span-2 font-medium text-slate-800 dark:text-zinc-100">: {selectedItem.total_amount ? `Rp ${Number(selectedItem.total_amount).toLocaleString('id-ID')}` : "-"}</span>
                                    </div>
                                </div>
                            )}

                            {selectedItem.category === "attendance_request" && (
                                <div>
                                    <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-2">Perbandingan Data Kehadiran</p>
                                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-zinc-900/50 p-3 rounded-lg border border-slate-200/80 dark:border-zinc-800/80">
                                        <div className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800 space-y-1">
                                            <span className="text-muted-foreground block text-[11px]">Record Saat Ini:</span>
                                            <p className="font-semibold text-slate-800 dark:text-zinc-200">
                                                {selectedItem.current?.status || "Belum ada record (Alpa)"}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground font-mono">
                                                {selectedItem.current?.in_time || selectedItem.current?.out_time
                                                    ? `${formatTimeOnly(selectedItem.current?.in_time)} s/d ${formatTimeOnly(selectedItem.current?.out_time)}`
                                                    : "Waktu: -"}
                                            </p>
                                        </div>
                                        <div className="p-2.5 rounded bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                                            <span className="text-emerald-700 dark:text-emerald-400 block text-[11px] font-medium">Nilai yang Diminta:</span>
                                            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                                                {selectedItem.status || selectedItem.custom_attendance_type || "Hadir"}
                                            </p>
                                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
                                                {selectedItem.new_check_in || selectedItem.in_time || selectedItem.new_check_out || selectedItem.out_time
                                                    ? `${formatTimeOnly(selectedItem.new_check_in || selectedItem.in_time)} s/d ${formatTimeOnly(selectedItem.new_check_out || selectedItem.out_time)}`
                                                    : "Waktu: -"}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Alasan */}
                            <div>
                                <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200 mb-1">
                                    {selectedItem.category === "travel" || selectedItem.category === "expense" ? "Keperluan" : "Alasan"}
                                </p>
                                <p className="text-base text-slate-900 dark:text-zinc-100 font-normal leading-relaxed whitespace-pre-wrap">
                                    {selectedItem.reason || selectedItem.summary || "-"}
                                </p>
                            </div>

                            {/* Histori Persetujuan */}
                            <div>
                                <p className="text-base font-semibold text-slate-900 dark:text-zinc-50 mb-3">Histori Persetujuan</p>
                                <div className="space-y-3">
                                    {selectedItem.localStatus && (
                                        <div className="flex gap-3.5">
                                            <div className="flex flex-col items-center">
                                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0 mt-0.5 ${
                                                    selectedItem.localStatus === "Disetujui" ? "bg-green-600" : "bg-red-600"
                                                }`}>
                                                    {selectedItem.localStatus === "Disetujui" ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                                </div>
                                                <div className="w-[1.5px] bg-slate-300 dark:bg-zinc-700 flex-1 my-1 min-h-[30px]" />
                                            </div>
                                            <div className="space-y-0.5 pb-1">
                                                <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">Hari ini</p>
                                                <p className="text-sm text-slate-900 dark:text-zinc-100">
                                                    {selectedItem.localDate} - Permintaan {selectedItem.localStatus.toLowerCase()} oleh {selectedItem.localActionBy || "Penyetuju"}
                                                </p>
                                                <p className="text-sm text-slate-900 dark:text-zinc-100">
                                                    {selectedItem.localTime} WIB {selectedItem.localComment && `— Catatan: ${selectedItem.localComment}`}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex gap-3.5">
                                        <div className="flex flex-col items-center">
                                            <Clock className="w-5 h-5 text-slate-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                                            <div className="w-[1.5px] bg-slate-300 dark:bg-zinc-700 flex-1 my-1 min-h-[36px]" />
                                        </div>
                                        <div className="space-y-0.5 pb-1">
                                            <p className="text-sm font-normal text-slate-900 dark:text-zinc-100">{historyInfo.relativeText}</p>
                                            <p className="text-sm font-normal text-slate-900 dark:text-zinc-100">
                                                {historyInfo.dateFormatted} - Permintaan dibuat oleh {historyInfo.employeeName}
                                            </p>
                                            {historyInfo.timeFormatted !== "-" && (
                                                <p className="text-sm font-normal text-slate-900 dark:text-zinc-100">{historyInfo.timeFormatted}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Comment & Actions */}
                            {(!selectedItem.localStatus && selectedItem.status !== "Approved" && selectedItem.status !== "Rejected") ? (
                                <div className="space-y-5 pt-1">
                                    <Input 
                                        placeholder="Tambahkan Komentar" 
                                        className="w-full h-11 px-3.5 text-sm rounded-lg border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-slate-400" 
                                        value={comment}
                                        onChange={(e) => setComment(e.target.value)}
                                    />
                                    <div className="flex items-center justify-end gap-3.5">
                                        <Button 
                                            type="button"
                                            className="bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-base h-11 px-8 rounded-xl min-w-[120px] transition-colors shadow-none disabled:opacity-50 cursor-pointer"
                                            onClick={() => handleProcess("reject")}
                                            disabled={processMutation.isPending}
                                        >
                                            Tolak
                                        </Button>
                                        <Button 
                                            type="button"
                                            className="bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-base h-11 px-8 rounded-xl min-w-[120px] transition-colors shadow-none disabled:opacity-50 cursor-pointer"
                                            onClick={() => handleProcess("approve")}
                                            disabled={processMutation.isPending}
                                        >
                                            Setuju
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex justify-end pt-2">
                                    <Button 
                                        variant="outline" 
                                        className={`rounded-xl font-medium px-6 h-10 ${
                                            (selectedItem.localStatus || selectedItem.status) === "Disetujui" || selectedItem.status === "Approved"
                                                ? "border-green-600 text-green-700 bg-green-50" 
                                                : "border-red-600 text-red-700 bg-red-50"
                                        }`}
                                        onClick={() => setIsDialogOpen(false)}
                                    >
                                        {selectedItem.localStatus || (selectedItem.status === "Approved" ? "Disetujui" : selectedItem.status === "Rejected" ? "Ditolak" : selectedItem.status)}
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
