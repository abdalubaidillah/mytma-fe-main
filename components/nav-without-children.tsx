"use client";

import { usePathname } from "next/navigation";
import { type LucideIcon } from "lucide-react";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";

export function NavWithoutChildren({
	title,
	items,
}: {
	title?: string;
	items: {
		name: string;
		url: string;
		icon: LucideIcon;
	}[];
}) {
	const pathname = usePathname();

	return (
		<SidebarGroup>
			{title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
			<SidebarMenu>
				{items.map((item) => {
					const isActive = pathname === item.url || pathname.startsWith(item.url + "/");
					return (
						<SidebarMenuItem key={item.name}>
							<SidebarMenuButton 
								asChild 
								isActive={isActive}
								tooltip={item.name}
								className="hover:text-[#CD4849] hover:bg-[#CD4849]/5 data-[active=true]:bg-[#CD4849]/10 data-[active=true]:text-[#CD4849] data-[active=true]:border-l-[3px] data-[active=true]:border-[#CD4849] rounded-none rounded-r-md border-l-[3px] border-transparent transition-colors group/item"
							>
								<Link href={item.url}>
									<item.icon className={`transition-colors ${isActive ? "text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`} />
									<span className={`transition-colors ${isActive ? "font-semibold text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`}>{item.name}</span>
								</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}