"use client";

import * as React from "react";
import * as LucideIcons from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

import { NavUser } from "@/components/nav-user";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import NavTitle from "@/components/nav-title";
import useRoles from "@/hooks/zustand/use-roles";
import { Menu } from "@/app/(protected)/admin/manage-menus/page";

// Helper to resolve icon
const getIcon = (iconName: string | null) => {
    if (!iconName) return null;
    const Icon = LucideIcons[iconName as keyof typeof LucideIcons] as LucideIcons.LucideIcon;
    return Icon || LucideIcons.Circle; // Fallback icon
};

export function DefaultSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { roles, isLoading } = useRoles();
    const pathname = usePathname();

    // Aggregate and process menus
    const { groupedMenus, ungroupedMenus } = React.useMemo(() => {
        if (!roles || roles.length === 0) return { groupedMenus: {}, ungroupedMenus: [] };

        const allMenus = new Map<string, Menu>();

        // Collect all distinct menus from all roles
        roles.forEach(role => {
            if (role.menus?.data) {
                role.menus.data.forEach(menu => {
                    // Reset children for client-side reconstruction to avoid duplication if re-processing
                    allMenus.set(menu.id, { ...menu, children: { data: [] } });
                });
            }
        });

        const rootMenus: Menu[] = [];

        const menusList = Array.from(allMenus.values());

        // Sort to ensure parent is processed? No, we map by ID. Order doesn't matter for linking.
        menusList.forEach(item => {
            if (item.parent_id && allMenus.has(item.parent_id)) {
                const parent = allMenus.get(item.parent_id)!;
                if (!parent.children) parent.children = { data: [] };
                parent.children.data.push(item);
            } else {
                if (!item.parent_id) {
                    rootMenus.push(item);
                }
                // If item has parent_id but parent not found in allowed menus, 
                // we treating it as hidden or root?
                // Current logic: if parent not found, it's NOT pushed to rootMenus. It's orphaned/hidden.
                // This is correct for security (if you don't have access to parent, you shouldn't see child usually, 
                // or maybe you should see it as root? user didn't specify. Assumed hidden/broken tree).
            }
        });

        // Now group by module
        const groups: Record<string, Menu[]> = {};
        const ungrouped: Menu[] = [];

        // Sort roots by order
        rootMenus.sort((a, b) => (a.order || 0) - (b.order || 0));

        rootMenus.forEach(menu => {
            if (menu.name === "Admin" || menu.name === "Security") return;

            if (menu.module) {
                if (!groups[menu.module]) {
                    groups[menu.module] = [];
                }
                groups[menu.module].push(menu);
            } else {
                ungrouped.push(menu);
            }
        });

        return { groupedMenus: groups, ungroupedMenus: ungrouped };

    }, [roles]);

    const renderItem = (menu: Menu, level = 0) => {
        let menuTitle = menu.title;
        if (menuTitle === "Pengajuan Cuti") menuTitle = "Daftar Cuti";

        const Icon = getIcon(menu.icon);
        const hasChildren = menu.children && menu.children.data && menu.children.data.length > 0;

        const isActive = menu.route?.data?.path === pathname;

        const isChildActive = (m: Menu): boolean => {
            if (m.route?.data?.path === pathname) return true;
            if (m.children?.data) {
                return m.children.data.some(c => isChildActive(c));
            }
            return false;
        };
        const isOpen = isChildActive(menu);

        const url = menu.route?.data?.path || "#";

        // Base padding (0.5rem = 8px) + Level * Indent (e.g. 12px or 16px)
        const paddingLeft = `${0.5 + level * 1}rem`;

        if (hasChildren) {
            const sortedChildren = menu.children!.data.sort((a, b) => (a.order || 0) - (b.order || 0));

            return (
                <Collapsible key={menu.id} asChild defaultOpen={isOpen} className="group/collapsible">
                    <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                            <SidebarMenuButton
                                tooltip={menuTitle}
                                isActive={isActive}
                                style={{ paddingLeft }}
                            >
                                {Icon && <Icon />}
                                <span>{menuTitle}</span>
                                <LucideIcons.ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                            </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                            <SidebarMenu className="gap-1 pt-1">
                                {sortedChildren.map(child => renderItem(child, level + 1))}
                            </SidebarMenu>
                        </CollapsibleContent>
                    </SidebarMenuItem>
                </Collapsible>
            );
        }

        return (
            <SidebarMenuItem key={menu.id}>
                <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={menuTitle}
                    style={{ paddingLeft }}
                >
                    <Link href={url}>
                        {Icon && <Icon />}
                        <span>{menuTitle}</span>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        );
    };

    return (
        <Sidebar collapsible="icon" {...props}>
            <SidebarHeader>
                <NavTitle />
            </SidebarHeader>
            <SidebarContent>
                {isLoading ? (
                    <div className="p-4 text-sm text-muted-foreground">Loading navigation...</div>
                ) : (
                    <>
                        {/* Ungrouped / Root Items */}
                        {ungroupedMenus.length > 0 && (
                            <SidebarGroup className="group-data-[collapsible=icon]:hidden">
                                <SidebarMenu>
                                    {ungroupedMenus.map(menu => renderItem(menu, 0))}
                                </SidebarMenu>
                            </SidebarGroup>
                        )}

                        {/* Grouped Items */}
                        {Object.entries(groupedMenus).map(([moduleName, menus]) => (
                            <SidebarGroup key={moduleName} className="group-data-[collapsible=icon]:hidden">
                                <SidebarGroupLabel className="capitalize">{moduleName}</SidebarGroupLabel>
                                <SidebarMenu>
                                    {menus.map(menu => renderItem(menu, 0))}
                                </SidebarMenu>
                            </SidebarGroup>
                        ))}
                    </>
                )}
            </SidebarContent>
            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}