"use client";

import { Menu } from "@/app/(protected)/admin/manage-menus/page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Command, CommandInput } from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

interface MenuSelectorProps {
    value: string[];
    onChange: (value: string[]) => void;
    menus: Menu[];
    loading?: boolean;
}

export function MenuSelector({ value, onChange, menus, loading }: MenuSelectorProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

    const toggleGroup = (moduleName: string) => {
        setCollapsedGroups((prev) => ({
            ...prev,
            [moduleName]: !prev[moduleName],
        }));
    };

    const filteredOptions = useMemo(() => {
        if (!searchQuery) return menus;
        return menus.filter((menu) =>
            menu.title.toLowerCase().includes(searchQuery.toLowerCase()) || menu?.module?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [menus, searchQuery]);

    const ungroupedMenus = useMemo(() => {
        return filteredOptions.filter((menu) => !menu.module);
    }, [filteredOptions]);

    const groupedMenus = useMemo(() => {
        const groups: Record<string, Menu[]> = {};

        filteredOptions.forEach((menu) => {
            if (menu.module) {
                if (!groups[menu.module]) {
                    groups[menu.module] = [];
                }
                groups[menu.module].push(menu);
            }
        });

        return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
    }, [filteredOptions]);

    // Flatten menus for easy lookup
    const menuMap = useMemo(() => {
        const map = new Map<string, Menu>();
        const traverse = (items: Menu[]) => {
            items.forEach((item) => {
                map.set(item.id, item);
                if (item.children?.data) {
                    traverse(item.children.data);
                }
            });
        };
        traverse(menus);
        return map;
    }, [menus]);

    const isAllSelected = useMemo(() => {
        if (menuMap.size === 0) return false;
        return Array.from(menuMap.keys()).every(id => value.includes(id));
    }, [menuMap, value]);

    const handleSelectAll = () => {
        if (isAllSelected) {
            onChange([]);
        } else {
            onChange(Array.from(menuMap.keys()));
        }
    };

    const handleCheck = (menuId: string, checked: boolean) => {
        if (checked) {
            const newSelected = new Set(value);
            newSelected.add(menuId);

            // Recursively check parents
            let currentId: string | null = menuId;
            while (currentId) {
                const menu = menuMap.get(currentId);
                if (menu?.parent_id) {
                    newSelected.add(menu.parent_id);
                    currentId = menu.parent_id;
                } else {
                    currentId = null;
                }
            }
            onChange(Array.from(newSelected));
        } else {
            // Uncheck logic: remove item and all children
            const toRemove = new Set<string>();
            const collectChildren = (id: string) => {
                toRemove.add(id);
                const menu = menuMap.get(id);
                if (menu?.children?.data) {
                    menu.children.data.forEach(child => collectChildren(child.id));
                }
            };
            collectChildren(menuId);

            onChange(value.filter((id) => !toRemove.has(id)));
        }
    };

    // Helper to recursively render menus
    const renderMenu = (menu: Menu, level = 0) => {
        // Safe access to nested children regardless of structure
        const childrenData = menu.children?.data ?? [];

        return (
            <div key={menu.id} className="flex flex-col gap-2">
                <div
                    className="flex items-center space-x-2"
                    style={{ marginLeft: `${level * 20}px` }}
                >
                    <Checkbox
                        id={`menu-${menu.id}`}
                        checked={value.includes(menu.id)}
                        onCheckedChange={(checked) => handleCheck(menu.id, checked as boolean)}
                    />
                    <Label
                        htmlFor={`menu-${menu.id}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                        {menu.title}
                    </Label>
                    <span className="text-xs text-muted-foreground">{menu?.route?.data?.path ? `(${menu.route.data.path})` : ""}</span>
                </div>
                {childrenData.map((child) => renderMenu(child, level + 1))}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-40 border rounded-md">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="border rounded-md p-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-4">
                <Command className="border rounded-md">
                    <CommandInput
                        placeholder="Cari menu..."
                        value={searchQuery}
                        onValueChange={setSearchQuery}
                    />
                </Command>
            </div>

            <div className="flex items-center justify-between pb-2 border-b mb-4">
                <div className="text-sm text-muted-foreground">
                    {value.length} terpilih
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleSelectAll}
                        disabled={loading || filteredOptions.length === 0}
                        className="h-8"
                    >
                        {isAllSelected ? "Hapus Semua" : "Pilih Semua"}
                    </Button>
                </div>
            </div>
            <ScrollArea className="h-[300px] pr-4">
                <div className="flex flex-col gap-6">
                    {ungroupedMenus.length > 0 && (
                        <div className="flex flex-col gap-3">
                            {ungroupedMenus.map((menu) => renderMenu(menu))}
                        </div>
                    )}
                    {groupedMenus.map(([moduleName, moduleMenus]) => {
                        const isCollapsed = collapsedGroups[moduleName];
                        return (
                            <div key={moduleName} className="flex flex-col gap-3">
                                <div
                                    className="flex items-center gap-2 font-semibold text-sm bg-muted/50 px-2 py-1.5 rounded-md cursor-pointer hover:bg-muted/70 transition-colors select-none"
                                    onClick={() => toggleGroup(moduleName)}
                                >
                                    {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                    <span>{moduleName}</span>
                                </div>
                                {!isCollapsed && (
                                    <div className="flex flex-col gap-3 pl-1">
                                        {moduleMenus.map((menu) => renderMenu(menu))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    {menus.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                            Tidak ada menu tersedia.
                        </p>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
