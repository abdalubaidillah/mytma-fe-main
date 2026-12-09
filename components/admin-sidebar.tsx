
"use client";

import * as React from "react";
import {
    IdCardIcon,
    KeyRoundIcon,
    UserIcon,
    LucideBookAlert,
    RouteIcon,
    LogsIcon,
    ClipboardList,
} from "lucide-react";

import { NavWithoutChildren } from "./nav-without-children";
import { NavUser } from "@/components/nav-user";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
} from "@/components/ui/sidebar";
import NavTitle from "./nav-title";

const data = {
    admin: [
        {
            name: "Manage Users",
            url: "/admin/manage-users",
            icon: UserIcon,
        },
        {
            name: "Manage Roles",
            url: "/admin/manage-roles",
            icon: IdCardIcon,
        },
        {
            name: "Manage Menus",
            url: "/admin/manage-menus",
            icon: RouteIcon,
        },
        {
            name: "Manage Permissions",
            url: "/admin/manage-permissions",
            icon: KeyRoundIcon,
        },
    ],
    security: [
        {
            name: "Audit Trail",
            url: "/admin/security-audit-trail",
            icon: LucideBookAlert,
        },
        {
            name: "Frontend Route Logs",
            url: "/admin/security/frontend-route-logs",
            icon: LogsIcon,
        },
    ],
    peminjaman: [
        {
            name: "Peminjaman Asset",
            url: "/peminjaman-asset",
            icon: ClipboardList,
        },
    ],
};

export function AdminSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar collapsible="icon" {...props}>
            <SidebarHeader>
                <NavTitle />
            </SidebarHeader>

            <SidebarContent>
                <NavWithoutChildren title="Admin" items={data.admin} />
                <NavWithoutChildren title="Security" items={data.security} />
                <NavWithoutChildren title="Layanan" items={data.peminjaman} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser adminPanel />
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}
