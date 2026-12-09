"use client";

import { GlobalSearch } from "@/components/global-search";
import { NotificationBell } from "@/components/notification-bell";

export default function Header() {
    return (
        <div className="flex items-center gap-2 flex-1 justify-end">
            <GlobalSearch />
            <NotificationBell />
        </div>
    );
}