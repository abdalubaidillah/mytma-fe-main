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

type LeafItem = {
	title: string;
	url: string;
};

// Tingkat 2: bisa berupa link langsung (punya url) atau cabang (punya items)
type SubItem = {
	title: string;
	url?: string;
	icon?: LucideIcon;
	items?: LeafItem[];
};

type NavItem = {
	title: string;
	url: string;
	icon?: LucideIcon;
	isActive?: boolean;
	items?: SubItem[];
};

type ActiveNode = { url?: string; items?: ActiveNode[] };

<<<<<<< HEAD
// Menu yang URL-nya berada di bawah URL menu lain
const NESTED_MENUS = ["/hrms/approvals/asset"];

const isUnder = (url: string, pathname: string) =>
	pathname === url || pathname.startsWith(url + "/");

const isUrlMatch = (url: string | undefined, pathname: string) =>
	!!url &&
	url !== "#" &&
	isUnder(url, pathname) &&
	// kalah dari menu yang lebih spesifik
	!NESTED_MENUS.some((nested) => nested.startsWith(url + "/") && isUnder(nested, pathname));
=======
// URL yang hanya aktif kalau sama persis, karena awalannya dipakai menu lain
const EXACT_URLS = ["/hrms/approvals"];

const isUrlMatch = (url: string | undefined, pathname: string) => {
	if (!url || url === "#") return false;
	if (pathname === url) return true;
	return !EXACT_URLS.includes(url) && pathname.startsWith(url + "/");
};
>>>>>>> f8946219a0517e317a8c620d454690669e58891f

// true kalau node itu sendiri atau salah satu turunannya cocok dengan URL saat ini
const nodeActive = (node: ActiveNode, pathname: string): boolean =>
	isUrlMatch(node.url, pathname) || (node.items?.some((child) => nodeActive(child, pathname)) ?? false);

export function NavWithChildren({
	title,
	items,
}: {
	title?: string;
	items: NavItem[];
}) {
	const pathname = usePathname();
	const { state, isMobile } = useSidebar();
	const isCollapsed = state === "collapsed" && !isMobile;

	// Menu tingkat 1 yang aktif berdasarkan URL saat ini
	const getActiveTitle = () => {
		return items.find((item) =>
			item.items?.some((sub) => nodeActive(sub, pathname))
		)?.title || items.find((item) => item.isActive)?.title || null;
	};

	// Cabang tingkat 2 yang aktif (kunci: "<tingkat1>/<tingkat2>")
	const getActiveSubKey = () => {
		for (const item of items) {
			const sub = item.items?.find((s) => s.items?.length && nodeActive(s, pathname));
			if (sub) return `${item.title}/${sub.title}`;
		}
		return null;
	};

	const [openItem, setOpenItem] = useState<string | null>(getActiveTitle());
	const [openSub, setOpenSub] = useState<string | null>(getActiveSubKey());

	// Update accordion yang terbuka saat pindah halaman (pathname berubah)
	useEffect(() => {
		const active = getActiveTitle();
		if (active) {
			setOpenItem(active);
		}
		const activeSub = getActiveSubKey();
		if (activeSub) {
			setOpenSub(activeSub);
		}
	}, [pathname]);

	return (
		<SidebarGroup>
			{title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
			<SidebarMenu>
				{items.map((item) => {
					const hasChildren = item.items && item.items.length > 0;
					const isGroupActive = hasChildren
						? item.items?.some((sub) => nodeActive(sub, pathname)) || item.isActive
						: isUrlMatch(item.url, pathname) || item.isActive;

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
												// Tingkat 2 yang punya cabang: tampilkan judulnya, lalu isinya di bawahnya
												if (subItem.items && subItem.items.length > 0) {
													return (
														<div key={subItem.title}>
															<DropdownMenuLabel className="pt-2 pb-1 text-[11px] font-semibold text-muted-foreground">
																{subItem.title}
															</DropdownMenuLabel>
															{subItem.items.map((leaf) => {
																const isLeafActive = isUrlMatch(leaf.url, pathname);
																return (
																	<DropdownMenuItem key={leaf.title} asChild>
																		<Link
																			href={leaf.url}
																			className={`flex items-center w-full pl-4 pr-2 py-1.5 cursor-pointer rounded-md transition-colors ${
																				isLeafActive
																					? "bg-[#CD4849]/10 text-[#CD4849] font-medium"
																					: "hover:text-[#CD4849] hover:bg-[#CD4849]/5"
																			}`}
																		>
																			<span>{leaf.title}</span>
																		</Link>
																	</DropdownMenuItem>
																);
															})}
														</div>
													);
												}

												// Tingkat 2 yang langsung link (misalnya Kalender)
												const isSubActive = isUrlMatch(subItem.url, pathname);
												return (
													<DropdownMenuItem key={subItem.title} asChild>
														<Link
															href={subItem.url ?? "#"}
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
										{item.items?.map((subItem) => {
											const subHasChildren = subItem.items && subItem.items.length > 0;
											const subKey = `${item.title}/${subItem.title}`;
											const isSubGroupActive = nodeActive(subItem, pathname);

											// Tingkat 2 yang punya cabang (Karyawan, Kehadiran, Cuti, Pengaturan, Persetujuan)
											if (subHasChildren && subItem.items) {
												return (
													<Collapsible
														key={subItem.title}
														asChild
														open={openSub === subKey}
														onOpenChange={(isOpen) => setOpenSub(isOpen ? subKey : null)}
														className="group/sub"
													>
														<SidebarMenuSubItem className="relative before:absolute before:left-[-0.6rem] before:top-3.5 before:w-2 before:h-px before:bg-slate-200">
															<CollapsibleTrigger asChild>
																<SidebarMenuSubButton asChild className="cursor-pointer hover:text-[#CD4849]">
																	<button
																		type="button"
																		className={`w-full ${isSubGroupActive ? "text-[#CD4849] font-medium" : ""}`}
																	>
																		{subItem.icon && <subItem.icon className={isSubGroupActive ? "text-[#CD4849]" : ""} />}
																		<span>{subItem.title}</span>
																		<ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/sub:rotate-90" />
																	</button>
																</SidebarMenuSubButton>
															</CollapsibleTrigger>
															<CollapsibleContent>
																<SidebarMenuSub className="border-slate-200 dark:border-slate-800">
																	{subItem.items.map((leaf) => (
																		<SidebarMenuSubItem key={leaf.title}>
																			<SidebarMenuSubButton
																				asChild
																				isActive={pathname === leaf.url}
																				className="data-[active=true]:text-[#CD4849] data-[active=true]:font-medium data-[active=true]:bg-transparent hover:text-[#CD4849]"
																			>
																				<Link href={leaf.url}>
																					<span>{leaf.title}</span>
																				</Link>
																			</SidebarMenuSubButton>
																		</SidebarMenuSubItem>
																	))}
																</SidebarMenuSub>
															</CollapsibleContent>
														</SidebarMenuSubItem>
													</Collapsible>
												);
											}

											// Tingkat 2 yang langsung link (Kalender, atau menu satu tingkat seperti Peminjaman)
											return (
												<SidebarMenuSubItem key={subItem.title} className="relative before:absolute before:left-[-0.6rem] before:top-1/2 before:w-2 before:h-px before:bg-slate-200">
													<SidebarMenuSubButton
														asChild
														isActive={isUrlMatch(subItem.url, pathname)}
														className="data-[active=true]:text-[#CD4849] data-[active=true]:font-medium data-[active=true]:bg-transparent hover:text-[#CD4849]"
													>
														<Link href={subItem.url ?? "#"}>
															{subItem.icon && <subItem.icon />}
															<span>{subItem.title}</span>
														</Link>
													</SidebarMenuSubButton>
												</SidebarMenuSubItem>
											);
										})}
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