"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ShieldAlert, User, Filter, RefreshCcw, Bot, Calendar } from "lucide-react";
import { fetchAuditTrail } from "@/lib/api-hrms";
import { getActionMeta, getPerformerName, AuditDetailView, formatAuditDate, cleanAuditText } from "./audit-trail-utils";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export default function AuditTrailMainPage() {
    const [search, setSearch] = useState("");
    const [docTypeFilter, setDocTypeFilter] = useState("all");
    const [actionFilter, setActionFilter] = useState("all");
    const [monthFilter, setMonthFilter] = useState("all");
    const [yearFilter, setYearFilter] = useState("all");

    const { data: auditData, isLoading, refetch, isRefetching } = useQuery({
        queryKey: ["audit-trail", "all"],
        queryFn: () => fetchAuditTrail({ limit: 100 }),
    });

    const months = [
        { value: "all", label: "Semua Bulan" },
        { value: "1", label: "Januari" },
        { value: "2", label: "Februari" },
        { value: "3", label: "Maret" },
        { value: "4", label: "April" },
        { value: "5", label: "Mei" },
        { value: "6", label: "Juni" },
        { value: "7", label: "Juli" },
        { value: "8", label: "Agustus" },
        { value: "9", label: "September" },
        { value: "10", label: "Oktober" },
        { value: "11", label: "November" },
        { value: "12", label: "Desember" },
    ];

    const availableYears = useMemo(() => {
        const years = new Set<string>();
        const currentYear = new Date().getFullYear();
        years.add(currentYear.toString());
        years.add((currentYear - 1).toString());
        auditData?.forEach((log) => {
            if (log.creation) {
                const y = new Date(log.creation).getFullYear();
                if (!isNaN(y)) years.add(y.toString());
            }
        });
        return Array.from(years).sort((a, b) => Number(b) - Number(a));
    }, [auditData]);

    const filteredData = auditData?.filter((log) => {
        const searchText = search.toLowerCase();
        const matchSearch =
            (log.title || "").toLowerCase().includes(searchText) ||
            (log.detail || "").toLowerCase().includes(searchText) ||
            (log.actor_name || "").toLowerCase().includes(searchText) ||
            (log.action || "").toLowerCase().includes(searchText) ||
            (log.content || "").toLowerCase().includes(searchText) ||
            (log.document_name || "").toLowerCase().includes(searchText) ||
            (log.document_type || "").toLowerCase().includes(searchText) ||
            (log.employee_name || "").toLowerCase().includes(searchText) ||
            (log.employee_id || "").toLowerCase().includes(searchText) ||
            (log.comment_by_name || "").toLowerCase().includes(searchText) ||
            (log.comment_by || "").toLowerCase().includes(searchText);

        const matchDocType = docTypeFilter === "all" || log.document_type === docTypeFilter;
        const matchAction = actionFilter === "all" || log.action === actionFilter;

        const logDate = log.creation ? new Date(log.creation) : null;
        const matchMonth =
            monthFilter === "all" ||
            (logDate && (logDate.getMonth() + 1).toString() === monthFilter);
        const matchYear =
            yearFilter === "all" ||
            (logDate && logDate.getFullYear().toString() === yearFilter);

        return matchSearch && matchDocType && matchAction && matchMonth && matchYear;
    }) || [];

    // Combine standard document types from BE spec with any found in auditData
    const uniqueDocTypes = useMemo(() => {
        const standard = ["Leave Application", "Attendance", "Leave Allocation", "Employee"];
        const set = new Set<string>(standard);
        auditData?.forEach((log) => {
            if (log.document_type) set.add(log.document_type);
        });
        return Array.from(set);
    }, [auditData]);

    return (
        <div className="w-full pb-12 animate-in fade-in duration-500">
            <div className="mb-6">
                <div className="flex items-center mb-1">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                        <ShieldAlert className="h-6 w-6 text-[#CD4849]" />
                        Audit Trail
                    </h1>
                </div>
                <p className="text-muted-foreground text-sm">
                    Log aktivitas sistem, mencatat semua perubahan data (Create, Update, Submit, Cancel, Delete) oleh pengguna.
                </p>
            </div>

            <div className="bg-card border border-border rounded-xl shadow-sm p-4 mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Cari aktivitas, pelaku, atau dokumen..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 bg-background border-border"
                        />
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                        <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                        <Select value={docTypeFilter} onValueChange={setDocTypeFilter}>
                            <SelectTrigger className="w-full sm:w-40 bg-background">
                                <SelectValue placeholder="Semua Dokumen" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Dokumen</SelectItem>
                                {uniqueDocTypes.map((type) => (
                                    <SelectItem key={type} value={type}>{type}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={actionFilter} onValueChange={setActionFilter}>
                            <SelectTrigger className="w-full sm:w-36 bg-background">
                                <SelectValue placeholder="Semua Aksi" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Aksi</SelectItem>
                                <SelectItem value="approve">Approve</SelectItem>
                                <SelectItem value="reject">Reject</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="expired">Expired</SelectItem>
                                <SelectItem value="auto_absent">Auto Absent</SelectItem>
                                <SelectItem value="adjust">Adjust</SelectItem>
                                <SelectItem value="edit">Edit</SelectItem>
                                <SelectItem value="delete">Delete</SelectItem>
                                <SelectItem value="note">Catatan / Submit</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={monthFilter} onValueChange={setMonthFilter}>
                            <SelectTrigger className="w-full sm:w-32 bg-background">
                                <SelectValue placeholder="Semua Bulan" />
                            </SelectTrigger>
                            <SelectContent>
                                {months.map((m) => (
                                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={yearFilter} onValueChange={setYearFilter}>
                            <SelectTrigger className="w-full sm:w-28 bg-background">
                                <SelectValue placeholder="Semua Tahun" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Tahun</SelectItem>
                                {availableYears.map((yr) => (
                                    <SelectItem key={yr} value={yr}>{yr}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => refetch()} 
                    disabled={isRefetching || isLoading}
                    className="shrink-0"
                >
                    <RefreshCcw className={`h-4 w-4 mr-2 ${isRefetching ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/80">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground w-48">Waktu</TableHead>
                            <TableHead className="font-semibold text-muted-foreground w-44">Dokumen</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Aktivitas</TableHead>
                            <TableHead className="font-semibold text-muted-foreground w-48 text-right">Dilakukan Oleh</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 8 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-full max-w-[400px]" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-32 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filteredData.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-16 text-muted-foreground">
                                    <ShieldAlert className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
                                    <p className="font-medium text-base">Tidak ada log aktivitas.</p>
                                    <p className="text-sm mt-1">
                                        {search || docTypeFilter !== 'all' 
                                            ? "Ubah kata kunci pencarian atau filter dokumen." 
                                            : "Sistem belum mencatat aktivitas apa pun."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredData.map((log, i) => {
                                const actionMeta = getActionMeta(log.action, log.content);
                                const ActionIcon = actionMeta.icon;
                                const performer = getPerformerName(log);
                                const isSystem = performer === "Sistem";

                                return (
                                    <TableRow key={i} className="hover:bg-muted/50 transition-colors group">
                                        <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                                            {formatAuditDate(log.creation)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1 items-start">
                                                <Badge variant="outline" className="font-medium text-[10px] bg-background">
                                                    {log.document_type}
                                                </Badge>
                                                {log.grouped ? (
                                                    <Badge variant="secondary" className="text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200">
                                                        Submit Periode ({log.count ?? 0} data{log.employee_count ? `, ${log.employee_count} staf` : ""})
                                                    </Badge>
                                                ) : (
                                                    <span className="text-xs font-mono font-medium text-foreground">
                                                        {log.document_name || "-"}
                                                    </span>
                                                )}
                                                {(log.employee_name || log.employee_id) && (
                                                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                                        <User className="h-3 w-3" />
                                                        {log.employee_name || log.employee_id}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-start gap-2.5">
                                                <div className={`mt-0.5 p-1 rounded-md shrink-0 border ${actionMeta.badgeClass}`}>
                                                    <ActionIcon className="h-3.5 w-3.5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-sm font-medium text-foreground leading-snug">
                                                            {cleanAuditText(log.title || log.content)}
                                                        </span>
                                                        {log.action && (
                                                            <Badge variant="outline" className={`text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0 ${actionMeta.badgeClass}`}>
                                                                {actionMeta.label}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    {log.detail && (
                                                        <AuditDetailView detail={log.detail} />
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-col items-end gap-0.5">
                                                <span className="text-sm font-medium text-foreground flex items-center gap-1.5 justify-end">
                                                    {isSystem ? (
                                                        <Bot className="h-3.5 w-3.5 text-muted-foreground" />
                                                    ) : (
                                                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                                                    )}
                                                    {performer}
                                                </span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>
            
            {!isLoading && filteredData.length > 0 && (
                <div className="mt-4 text-center text-xs text-muted-foreground">
                    Menampilkan {filteredData.length} aktivitas terbaru.
                </div>
            )}
        </div>
    );
}
