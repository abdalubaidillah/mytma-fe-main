"use client";

import * as React from "react";
import {
	HomeIcon,
	Users,
	CalendarCheck,
	CalendarOff,
	Wallet,
	CheckSquare,
	BarChart3,
	Settings2,
	Building2,
	Clock,
	CalendarDays,
	ClipboardList,
	UserCheck,
	GitBranch,
	Briefcase,
	UsersRound,
	CalendarClock,
	CalendarRange,
	CalendarMinus,
	Scale,
	Receipt,
	FileText,
	ListChecks,
	History,
} from "lucide-react";

import { NavWithChildren } from "./nav-with-children";
import { NavWithoutChildren } from "./nav-without-children";
import { NavUser } from "@/components/nav-user";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";
import NavTitle from "./nav-title";

const data = {
	core: [
		{
			name: "Dashboard",
			url: "/dashboard",
			icon: HomeIcon,
		},
	],
	hrms_collapsible: [
		{
			title: "Karyawan",
			url: "#",
			icon: Users,
			isActive: false,
			items: [
				{ title: "Daftar Karyawan", url: "/hrms/employees" },
				// { title: "Penempatan Karyawan", url: "/hrms/employees/configuration" },
			],
		},
		{
			title: "Kehadiran",
			url: "#",
			icon: CalendarCheck,
			isActive: false,
			items: [
				{ title: "Daftar Kehadiran", url: "/hrms/attendance/list" },
			],
		},
		{
			title: "Cuti",
			url: "#",
			icon: CalendarOff,
			isActive: false,
			items: [
				{ title: "Daftar Cuti", url: "/hrms/leave/applications" },
				{ title: "Alokasi Cuti", url: "/hrms/leave/allocation" },
			],
		},
		
		{
    		title: "Peminjaman Asset",
    		url: "#",
    		icon: ClipboardList,
    		isActive: false,
    		items: [
        		{
            	title: "Daftar Kategori",
           		url: "/peminjaman-asset/daftar-kategori",
        		},
        		{
            	title: "Daftar Asset",
            	url: "/peminjaman-asset/daftar-asset",
        		},
        		{
            	title: "Daftar Peminjaman",
            	url: "/peminjaman-asset/daftar-peminjaman",
        		},
        		{
            	title: "Daftar Pengembalian",
            	url: "/peminjaman-asset/daftar-pengembalian",
        		},
    		],
		},

		{
			title: "Kalender",
			url: "/hrms/leave/calendar",
			icon: CalendarDays,
		},

		{
			title: "Pengaturan",
			url: "#",
			icon: Settings2,
			isActive: false,
			items: [
				{ title: "Organisasi", url: "/hrms/settings/organization" },
				{ title: "Kehadiran", url: "/hrms/settings/attendance" },
				{ title: "Cuti", url: "/hrms/settings/leave" },
			],
		},
	],
	operations: [
		{
			name: "Persetujuan",
			url: "/hrms/approvals",
			icon: CheckSquare,
		},
		{
			name: "Audit Trail",
			url: "/hrms/audit-trail",
			icon: History,
		},
	],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<NavTitle />
			</SidebarHeader>
			<SidebarContent>
				<NavWithoutChildren items={data.core} />
				<NavWithChildren items={data.hrms_collapsible} />
				<NavWithoutChildren items={data.operations} />
			</SidebarContent>
			<SidebarFooter>
				<NavUser />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}

