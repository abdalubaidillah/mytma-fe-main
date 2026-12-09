"use client";

import * as React from "react";
import { Bell, CheckCheck, Filter, Loader2, CalendarDays, CalendarCheck, UserCheck, Megaphone, Share2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    fetchNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    NotificationRecord,
} from "@/lib/api-hrms";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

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

function NotificationCard({
    notification,
    onMarkRead,
}: {
    notification: NotificationRecord;
    onMarkRead: (name: string) => void;
}) {
    const isUnread = notification.read === 0;

    return (
        <div
            className={`
                flex items-start gap-4 p-4 rounded-lg border transition-all duration-200
                ${isUnread
                    ? "bg-accent/30 border-accent shadow-sm"
                    : "bg-card border-border hover:bg-accent/10"}
            `}
        >
            <div className="mt-0.5 shrink-0 p-2.5 rounded-full bg-accent/50 border border-border/50">
                {getNotificationIcon(notification)}
            </div>

            <div className="flex-1 min-w-0">
                <p className={`text-sm leading-relaxed ${isUnread ? "font-semibold text-foreground" : "text-foreground/80"}`}>
                    {notification.subject}
                </p>
                {notification.email_content && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {notification.email_content.replace(/<[^>]*>/g, "")}
                    </p>
                )}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                        {timeAgo(notification.creation)}
                    </span>
                    {notification.document_type && (
                        <span className="text-xs text-muted-foreground/70 bg-muted px-2 py-0.5 rounded-full">
                            {notification.document_type}
                        </span>
                    )}
                    {notification.from_user && (
                        <span className="text-xs text-muted-foreground/70">
                            dari {notification.from_user}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                {isUnread && (
                    <>
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-muted-foreground"
                            onClick={() => onMarkRead(notification.name)}
                        >
                            Tandai dibaca
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}

export default function NotificationsPage() {
    const [activeTab, setActiveTab] = React.useState("all");
    const [page, setPage] = React.useState(0);
    const pageSize = 20;
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["notifications-page", activeTab, page],
        queryFn: () =>
            fetchNotifications({
                only_unread: activeTab === "unread" ? 1 : undefined,
                limit: pageSize,
                offset: page * pageSize,
            }),
        staleTime: 15_000,
    });

    const notifications = data?.records ?? [];
    const total = data?.total ?? 0;
    const totalPages = Math.ceil(total / pageSize);

    const markReadMutation = useMutation({
        mutationFn: markNotificationRead,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications-page"] });
            queryClient.invalidateQueries({ queryKey: ["notification-unread-count"] });
            queryClient.invalidateQueries({ queryKey: ["notifications-list"] });
        },
    });

    const markAllReadMutation = useMutation({
        mutationFn: markAllNotificationsRead,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications-page"] });
            queryClient.invalidateQueries({ queryKey: ["notification-unread-count"] });
            queryClient.invalidateQueries({ queryKey: ["notifications-list"] });
        },
    });

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Bell className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight">Notifikasi</h1>
                        <p className="text-sm text-muted-foreground">
                            {total} notifikasi
                        </p>
                    </div>
                </div>

                <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => markAllReadMutation.mutate()}
                    disabled={markAllReadMutation.isPending}
                >
                    <CheckCheck className="h-4 w-4" />
                    Tandai semua dibaca
                </Button>
            </div>

            <Separator />

            {/* Tabs: All / Unread */}
            <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setPage(0); }}>
                <TabsList>
                    <TabsTrigger value="all" className="gap-1.5">
                        <Filter className="h-3.5 w-3.5" />
                        Semua
                    </TabsTrigger>
                    <TabsTrigger value="unread" className="gap-1.5">
                        <Bell className="h-3.5 w-3.5" />
                        Belum dibaca
                    </TabsTrigger>
                </TabsList>

                <TabsContent value={activeTab} className="mt-4 space-y-3">
                    {isLoading ? (
                        <div className="space-y-3">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="flex items-start gap-4 p-4 rounded-lg border">
                                    <Skeleton className="h-6 w-6 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-3 w-1/3" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16">
                            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                                <Bell className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <p className="text-sm font-medium text-muted-foreground">
                                {activeTab === "unread"
                                    ? "Semua notifikasi sudah dibaca"
                                    : "Belum ada notifikasi"}
                            </p>
                            <p className="text-xs text-muted-foreground/70 mt-1">
                                Notifikasi akan muncul saat ada aktivitas terkait
                            </p>
                        </div>
                    ) : (
                        <>
                            {notifications.map((n) => (
                                <NotificationCard
                                    key={n.name}
                                    notification={n}
                                    onMarkRead={(name) => markReadMutation.mutate(name)}
                                />
                            ))}

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between pt-4">
                                    <p className="text-xs text-muted-foreground">
                                        Halaman {page + 1} dari {totalPages}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPage((p) => Math.max(0, p - 1))}
                                            disabled={page === 0}
                                        >
                                            Sebelumnya
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setPage((p) => p + 1)}
                                            disabled={page >= totalPages - 1}
                                        >
                                            Selanjutnya
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    );
}
