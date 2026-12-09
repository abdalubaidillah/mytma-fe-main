import React, { useState } from "react";
import {
    CheckCircle2,
    XCircle,
    Sliders,
    FileEdit,
    Trash2,
    History,
    Sparkles,
    FlaskConical,
    FileText,
    AlertCircle,
    Clock,
    FileClock,
    Bot,
} from "lucide-react";

export interface ActionMeta {
    label: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
}

export function getActionMeta(action?: string, content?: string): ActionMeta {
    const act = (action || "").toLowerCase();

    if (act === "approve") {
        return {
            label: "Approve",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
            icon: CheckCircle2,
        };
    }
    if (act === "reject") {
        return {
            label: "Reject",
            badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800",
            icon: XCircle,
        };
    }
    if (act === "pending") {
        return {
            label: "Pending",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800",
            icon: FileClock,
        };
    }
    if (act === "expired") {
        return {
            label: "Expired",
            badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
            icon: Clock,
        };
    }
    if (act === "auto_absent") {
        return {
            label: "Auto Absent",
            badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800",
            icon: Bot,
        };
    }
    if (act === "adjust") {
        return {
            label: "Adjust",
            badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800",
            icon: Sliders,
        };
    }
    if (act === "edit") {
        return {
            label: "Edit",
            badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800",
            icon: FileEdit,
        };
    }
    if (act === "delete") {
        return {
            label: "Delete",
            badgeClass: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800",
            icon: Trash2,
        };
    }
    if (act === "backfill") {
        return {
            label: "Backfill",
            badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800",
            icon: History,
        };
    }
    if (act === "cleanup") {
        return {
            label: "Cleanup",
            badgeClass: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-800",
            icon: Sparkles,
        };
    }
    if (act === "data_test") {
        return {
            label: "Test Data",
            badgeClass: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800",
            icon: FlaskConical,
        };
    }
    if (act === "note") {
        return {
            label: "Catatan",
            badgeClass: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
            icon: FileText,
        };
    }

    // Fallback based on content keywords
    const lowerContent = (content || "").toLowerCase();
    if (lowerContent.includes("approve") || lowerContent.includes("disetujui")) {
        return {
            label: "Approve",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
            icon: CheckCircle2,
        };
    }
    if (lowerContent.includes("reject") || lowerContent.includes("ditolak") || lowerContent.includes("batal")) {
        return {
            label: "Reject",
            badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800",
            icon: XCircle,
        };
    }
    if (lowerContent.includes("expired") || lowerContent.includes("kedaluwarsa")) {
        return {
            label: "Expired",
            badgeClass: "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
            icon: Clock,
        };
    }
    if (lowerContent.includes("delete") || lowerContent.includes("hapus")) {
        return {
            label: "Delete",
            badgeClass: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800",
            icon: Trash2,
        };
    }
    if (lowerContent.includes("update") || lowerContent.includes("ubah") || lowerContent.includes("edit")) {
        return {
            label: "Edit",
            badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800",
            icon: FileEdit,
        };
    }

    return {
        label: "Aktivitas",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
        icon: AlertCircle,
    };
}

export function getPerformerName(log: { actor_name?: string | null; comment_by_name?: string | null; comment_by?: string | null; owner?: string | null; employee_name?: string | null }): string {
    const raw = (log.actor_name || log.comment_by_name || log.employee_name || log.comment_by || log.owner || "").trim();
    if (!raw) return "Sistem";
    const lower = raw.toLowerCase();
    if (lower === "system" || lower === "guest" || lower === "sistem") {
        return "Sistem";
    }
    return raw;
}

export function cleanAuditText(text?: string | null): string {
    if (!text) return "";
    return text.trim();
}

export function formatAuditDate(dateStr?: string | null): string {
    if (!dateStr) return "-";
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        const day = String(d.getDate()).padStart(2, "0");
        const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
        const month = months[d.getMonth()];
        const year = d.getFullYear();
        const hours = String(d.getHours()).padStart(2, "0");
        const minutes = String(d.getMinutes()).padStart(2, "0");
        const seconds = String(d.getSeconds()).padStart(2, "0");
        return `${day} ${month} ${year}, ${hours}:${minutes}:${seconds}`;
    } catch {
        return dateStr;
    }
}

export function AuditDetailView({ detail }: { detail?: string | null }) {
    const [expanded, setExpanded] = useState(false);
    const cleaned = cleanAuditText(detail);
    if (!cleaned) return null;

    const isLong = cleaned.length > 120;

    return (
        <div className="mt-1 text-xs text-muted-foreground bg-slate-50 dark:bg-zinc-900/60 rounded-md p-2 border border-slate-200/80 dark:border-zinc-800/80">
            <p className={`whitespace-pre-wrap ${isLong && !expanded ? "line-clamp-2" : ""}`}>
                {cleaned}
            </p>
            {isLong && (
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        setExpanded(!expanded);
                    }}
                    className="text-[#CD4849] hover:underline text-[11px] font-medium mt-1 inline-block"
                >
                    {expanded ? "Ciutkan" : "Selengkapnya"}
                </button>
            )}
        </div>
    );
}

