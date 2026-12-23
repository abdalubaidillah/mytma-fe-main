"use client";

import * as React from "react";
import { Bell, Check, CheckCheck, ExternalLink, CalendarDays, CalendarCheck, UserCheck, Share2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
    fetchNotifications,
    fetchUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    NotificationRecord,
} from "@/lib/api-hrms";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

function timeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return "Baru saja";
    if (diffMin < 60) return `${diffMin} menit lalu`;
    if (diffHour < 24) return `${diffHour} jam lalu`;
    if (diffDay < 7) return `${diffDay} hari lalu`;
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function getNotificationIcon(n: NotificationRecord) {
    const docType = n.document_type?.toLowerCase() || "";
    
    if (docType.includes("leave")) {
        return <CalendarDays className="h-4 w-4 text-violet-500" />;
    }
    if (docType.includes("attendance")) {
        return <CalendarCheck className="h-4 w-4 text-emerald-500" />;
    }
    if (docType.includes("employee") || docType.includes("user")) {
        return <UserCheck className="h-4 w-4 text-blue-500" />;
    }
    if (n.type === "Share") {
        return <Share2 className="h-4 w-4 text-indigo-500" />;
    }
    
    return <Bell className="h-4 w-4 text-muted-foreground" />;
}

function NotificationItem({
    notification,
    onRead,
}: {
    notification: NotificationRecord;
    onRead: (name: string) => void;
}) {
    const router = useRouter();
    const isUnread = notification.read === 0;

    const handleClick = () => {
        if (isUnread) {
            onRead(notification.name);
        }
        // Navigate to link if available
        if (notification.link) {
            // Frappe links might be relative like /app/leave-application/xxx
            // We try to map them to our app routes
            const mappedUrl = mapFrappeLink(notification.link);
            if (mappedUrl) {
                router.push(mappedUrl);
            }
        }
    };

    return (
        <button
            onClick={handleClick}
            className={`
                w-full text-left px-4 py-3 transition-colors duration-150
                hover:bg-accent/50 cursor-pointer
                ${isUnread ? "bg-accent/30" : ""}
            `}
        >
            <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0 p-2 rounded-full bg-accent/50 border border-border/50">
                    {getNotificationIcon(notification)}
                </div>
                <div className="flex-1 min-w-0">
                    <p className={`text-sm leading-snug ${isUnread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                        {notification.subject}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">
                            {timeAgo(notification.creation)}
                        </span>
                        {notification.document_type && (
                            <span className="text-xs text-muted-foreground/70 bg-muted px-1.5 py-0.5 rounded">
                                {notification.document_type}
                            </span>
                        )}
                    </div>
                </div>
                {isUnread && (
                    <span className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0 animate-pulse" />
                )}
            </div>
        </button>
    );
}

function mapFrappeLink(link: string): string | null {
    // Map Frappe internal links to Next.js routes
    // e.g., /app/leave-application/LA-001 -> /Cuti/cuti
    // e.g., /app/attendance/ATT-001 -> /Cuti/kehadiran
    if (link.includes("leave-application") || link.includes("Leave Application")) {
        return "/Cuti/kehadiran/leave";
    }
    if (link.includes("attendance") || link.includes("Attendance")) {
        return "/Cuti/kehadiran";
    }
    if (link.includes("employee") || link.includes("Employee")) {
        return "/Cuti/karyawan";
    }
    if (link.includes("shift") || link.includes("Shift")) {
        return "/Cuti/kehadiran/shift";
    }
    if (link.includes("leave-allocation") || link.includes("Leave Allocation")) {
        return "/Cuti/kehadiran/leave";
    }
    return null;
}

import Link from "next/link";
export function NotificationBell() {
    const [open, setOpen] = React.useState(false);
    const queryClient = useQueryClient();
    const router = useRouter();

    // Poll unread count every 30 seconds
    const { data: unreadCount = 0 } = useQuery({
        queryKey: ["notification-unread-count"],
        queryFn: () => fetchUnreadCount(),
        refetchInterval: 30_000,
        refetchIntervalInBackground: false,
        staleTime: 10_000,
    });

    // Fetch notifications when popover opens
    const {
        data: notificationsData,
        isLoading,
    } = useQuery({
        queryKey: ["notifications-list"],
        queryFn: () => fetchNotifications({ limit: 20 }),
        enabled: open,
        staleTime: 15_000,
    });

    const notifications = notificationsData?.records ?? [];

    // Mark single notification read
    const markReadMutation = useMutation({
        mutationFn: markNotificationRead,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notification-unread-count"] });
            queryClient.invalidateQueries({ queryKey: ["notifications-list"] });
        },
    });

    // Mark all read
    const markAllReadMutation = useMutation({
        mutationFn: markAllNotificationsRead,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notification-unread-count"] });
            queryClient.invalidateQueries({ queryKey: ["notifications-list"] });
        },
    });

    const handleMarkRead = (name: string) => {
        markReadMutation.mutate(name);
    };

    const handleMarkAllRead = () => {
        markAllReadMutation.mutate();
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-9 w-9 rounded-full"
                    aria-label="Notifikasi"
                >
                    <Bell className="h-[1.15rem] w-[1.15rem]" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground leading-none animate-in zoom-in-50">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className="w-[380px] p-0 shadow-lg flex flex-col overflow-hidden"
                align="end"
                sideOffset={8}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-sm">Notifikasi</h3>
                        {unreadCount > 0 && (
                            <span className="text-xs bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-full font-medium">
                                {unreadCount} baru
                            </span>
                        )}
                    </div>
                    {unreadCount > 0 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
                            onClick={handleMarkAllRead}
                            disabled={markAllReadMutation.isPending}
                        >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Tandai semua dibaca
                        </Button>
                    )}
                </div>

                {/* Notification List */}
                <div className="max-h-[400px] flex-1 min-h-0 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-thumb]:rounded-full">
                    {isLoading ? (
                        <div className="p-4 space-y-3">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex items-start gap-3">
                                    <Skeleton className="h-5 w-5 rounded-full" />
                                    <div className="flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-full" />
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 px-4">
                            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                                <Bell className="h-6 w-6 text-muted-foreground" />
                            </div>
                            <p className="text-sm text-muted-foreground font-medium">
                                Belum ada notifikasi
                            </p>
                            <p className="text-xs text-muted-foreground/70 mt-1">
                                Notifikasi akan muncul saat ada aktivitas
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {notifications.map((n) => (
                                <NotificationItem
                                    key={n.name}
                                    notification={n}
                                    onRead={handleMarkRead}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                    <div className="p-2 border-t bg-background shrink-0 mt-auto z-10 relative">
                        <Link 
                            href="/hrms/notifications"
                            onClick={(e) => {
                                // Delay the unmount to allow Next.js Link routing transition to execute
                                setTimeout(() => setOpen(false), 200);
                            }}
                            className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-md text-xs font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-foreground h-8 px-3 gap-1.5 text-muted-foreground relative z-20"
                        >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Lihat semua notifikasi
                        </Link>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}
