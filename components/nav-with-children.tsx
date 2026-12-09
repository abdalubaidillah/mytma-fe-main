"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

import { ChevronRight, type LucideIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	useSidebar,
} from "@/components/ui/sidebar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

export function NavWithChildren({
	title,
	items,
}: {
	title?: string;
	items: {
		title: string;
		url: string;
		icon?: LucideIcon;
		isActive?: boolean;
		items?: {
			title: string;
			url: string;
		}[];
	}[];
}) {
	const pathname = usePathname();
	const { state, isMobile } = useSidebar();
	const isCollapsed = state === "collapsed" && !isMobile;

	// Temukan menu yang aktif berdasarkan URL saat ini (cocokkan sub-item URL dengan pathname)
	const getActiveTitle = () => {
		return items.find((item) =>
			item.items?.some((sub) => pathname === sub.url || pathname.startsWith(sub.url + "/"))
		)?.title || items.find((item) => item.isActive)?.title || null;
	};

	const [openItem, setOpenItem] = useState<string | null>(getActiveTitle());

	// Update accordion yang terbuka saat pindah halaman (pathname berubah)
	useEffect(() => {
		const active = getActiveTitle();
		if (active) {
			setOpenItem(active);
		}
	}, [pathname]);

	return (
		<SidebarGroup>
			{title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
			<SidebarMenu>
				{items.map((item) => {
					const hasChildren = item.items && item.items.length > 0;
					const isGroupActive = hasChildren
						? item.items?.some((sub) => pathname === sub.url || pathname.startsWith(sub.url + "/")) || item.isActive
						: pathname === item.url || pathname.startsWith(item.url + "/") || item.isActive;

					if (isCollapsed) {
						if (hasChildren && item.items) {
							return (
								<SidebarMenuItem key={item.title}>
									<DropdownMenu>
										<Tooltip>
											<TooltipTrigger asChild>
												<DropdownMenuTrigger asChild>
													<SidebarMenuButton 
														isActive={isGroupActive}
														className={`group/item ${
															isGroupActive 
																? "bg-[#CD4849]/10 text-[#CD4849] border-l-[3px] border-[#CD4849] hover:bg-[#CD4849]/10 hover:text-[#CD4849] data-[state=open]:bg-[#CD4849]/10 data-[state=open]:text-[#CD4849] rounded-none rounded-r-md" 
																: "border-l-[3px] border-transparent hover:text-[#CD4849] hover:bg-[#CD4849]/5"
														}`}
													>
														{item.icon && <item.icon className={isGroupActive ? "text-[#CD4849]" : "group-hover/item:text-[#CD4849] transition-colors"} />}
														<span className={`transition-colors ${isGroupActive ? "font-semibold text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`}>{item.title}</span>
													</SidebarMenuButton>
												</DropdownMenuTrigger>
											</TooltipTrigger>
											<TooltipContent side="right" align="center">
												{item.title}
											</TooltipContent>
										</Tooltip>
										<DropdownMenuContent side="right" align="start" sideOffset={8} className="min-w-48">
											<DropdownMenuLabel className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
												{item.title}
											</DropdownMenuLabel>
											<DropdownMenuSeparator />
											{item.items.map((subItem) => {
												const isSubActive = pathname === subItem.url || pathname.startsWith(subItem.url + "/");
												return (
													<DropdownMenuItem key={subItem.title} asChild>
														<Link 
															href={subItem.url}
															className={`flex items-center w-full px-2 py-1.5 cursor-pointer rounded-md transition-colors ${
																isSubActive 
																	? "bg-[#CD4849]/10 text-[#CD4849] font-medium" 
																	: "hover:text-[#CD4849] hover:bg-[#CD4849]/5"
															}`}
														>
															<span>{subItem.title}</span>
														</Link>
													</DropdownMenuItem>
												);
											})}
										</DropdownMenuContent>
									</DropdownMenu>
								</SidebarMenuItem>
							);
						}

						return (
							<SidebarMenuItem key={item.title}>
								<SidebarMenuButton 
									asChild 
									isActive={isGroupActive}
									tooltip={item.title}
									className={`group/item ${
										isGroupActive 
											? "bg-[#CD4849]/10 text-[#CD4849] border-l-[3px] border-[#CD4849] hover:bg-[#CD4849]/10 hover:text-[#CD4849] rounded-none rounded-r-md" 
											: "border-l-[3px] border-transparent hover:text-[#CD4849] hover:bg-[#CD4849]/5"
									}`}
								>
									<Link href={item.url}>
										{item.icon && <item.icon className={isGroupActive ? "text-[#CD4849]" : "group-hover/item:text-[#CD4849] transition-colors"} />}
										<span className={`transition-colors ${isGroupActive ? "font-semibold text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`}>{item.title}</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						);
					}

					if (!hasChildren) {
						return (
							<SidebarMenuItem key={item.title}>
								<SidebarMenuButton 
									asChild 
									isActive={isGroupActive}
									tooltip={item.title}
									className={`group/item ${
										isGroupActive 
											? "bg-[#CD4849]/10 text-[#CD4849] border-l-[3px] border-[#CD4849] hover:bg-[#CD4849]/10 hover:text-[#CD4849] rounded-none rounded-r-md" 
											: "border-l-[3px] border-transparent hover:text-[#CD4849] hover:bg-[#CD4849]/5"
									}`}
								>
									<Link href={item.url}>
										{item.icon && <item.icon className={isGroupActive ? "text-[#CD4849]" : "group-hover/item:text-[#CD4849] transition-colors"} />}
										<span className={`transition-colors ${isGroupActive ? "font-semibold text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`}>{item.title}</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						);
					}

					return (
					<Collapsible 
						key={item.title} 
						asChild 
						open={openItem === item.title}
						onOpenChange={(isOpen) => setOpenItem(isOpen ? item.title : null)}
						className="group/collapsible"
					>
						<SidebarMenuItem>
							<CollapsibleTrigger asChild>
								<SidebarMenuButton 
									tooltip={item.title}
									className={`group/item ${
										isGroupActive 
											? "bg-[#CD4849]/10 text-[#CD4849] border-l-[3px] border-[#CD4849] hover:bg-[#CD4849]/10 hover:text-[#CD4849] data-[state=open]:bg-[#CD4849]/10 data-[state=open]:text-[#CD4849] rounded-none rounded-r-md" 
											: "border-l-[3px] border-transparent hover:text-[#CD4849] hover:bg-[#CD4849]/5"
									}`}
								>
									{item.icon && <item.icon className={isGroupActive ? "text-[#CD4849]" : "group-hover/item:text-[#CD4849] transition-colors"} />}
									<span className={`transition-colors ${isGroupActive ? "font-semibold text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`}>{item.title}</span>
									<ChevronRight className={`ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 ${isGroupActive ? "text-[#CD4849]" : "group-hover/item:text-[#CD4849]"}`} />
								</SidebarMenuButton>
							</CollapsibleTrigger>
							<CollapsibleContent>
								<SidebarMenuSub className="border-slate-200 dark:border-slate-800">
									{item.items?.map((subItem) => (
										<SidebarMenuSubItem key={subItem.title} className="relative before:absolute before:left-[-0.6rem] before:top-1/2 before:w-2 before:h-px before:bg-slate-200">
											<SidebarMenuSubButton 
												asChild 
												isActive={pathname === subItem.url}
												className="data-[active=true]:text-[#CD4849] data-[active=true]:font-medium data-[active=true]:bg-transparent hover:text-[#CD4849]"
											>
												<Link href={subItem.url}>
													<span>{subItem.title}</span>
												</Link>
											</SidebarMenuSubButton>
										</SidebarMenuSubItem>
									))}
								</SidebarMenuSub>
							</CollapsibleContent>
						</SidebarMenuItem>
					</Collapsible>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}
