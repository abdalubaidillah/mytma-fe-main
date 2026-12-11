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
			title: "IPI",
			url: "#",
			icon: Building2,
			isActive: false,
			items: [
				{
					title: "Karyawan",
					icon: Users,
					items: [{ title: "Daftar Karyawan", url: "/IPI/karyawan" }],
				},
				{
					title: "Kehadiran",
					icon: CalendarCheck,
					items: [{ title: "Daftar Kehadiran", url: "/IPI/kehadiran/list" }],
				},
				{
					title: "Cuti",
					icon: CalendarOff,
					items: [
						{ title: "Daftar Cuti", url: "/IPI/cuti/applications" },
						{ title: "Alokasi Cuti", url: "/IPI/cuti/allocation" },
					],
				},
				{
					title: "Kalender",
					icon: CalendarDays,
					url: "/IPI/kalender",
				},
				{
					title: "Pengaturan",
					icon: Settings2,
					items: [
						{ title: "Organisasi", url: "/IPI/pengaturan/organization" },
						{ title: "Kehadiran", url: "/IPI/pengaturan/attendance" },
						{ title: "Cuti", url: "/IPI/pengaturan/attendance/leave" },
					],
				},
			],
		},
		{
			title: "Peminjaman Asset",
			url: "#",
			icon: ClipboardList,
			isActive: false,
			items: [
				{ title: "Daftar Kategori", url: "/peminjaman-asset/daftar-kategori" },
				{ title: "Daftar Asset", url: "/peminjaman-asset/daftar-asset" },
				{ title: "Daftar Peminjaman", url: "/peminjaman-asset/daftar-peminjaman" },
				{ title: "Daftar Pengembalian", url: "/peminjaman-asset/daftar-pengembalian" },
			],
		},
	],
	approval: [
    {
        title: "Persetujuan",
        url: "#",
        icon: CheckSquare,
        isActive: false,
        items: [
            {
                title: "Cuti & Kehadiran",
                icon: CalendarCheck,
                url: "/hrms/approvals",
            },
            {
                title: "Peminjaman Asset",
                icon: ClipboardList,
                url: "/hrms/approvals/asset",
            },
        ],
    },
],
	operations: [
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
				<NavWithChildren items={data.approval} />
				<NavWithoutChildren items={data.operations} />
			</SidebarContent>
			<SidebarFooter>
				<NavUser />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
