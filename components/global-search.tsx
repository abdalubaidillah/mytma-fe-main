"use client";

import * as React from "react";
import {
    Search,
    Users,
    Building2,
    CalendarCheck,
    CalendarDays,
    Clock,
    FileText,
    Loader2,
    Command,
    ChevronRight,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { globalSearch, GlobalSearchResults } from "@/lib/api-hrms";
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

// Category configuration: icon, label, route mapping
const CATEGORIES = {
    employee: {
        label: "Karyawan",
        icon: Users,
        getLabel: (item: any) => item.employee_name || item.name,
        getDescription: (item: any) => [item.designation, item.department].filter(Boolean).join(" · ") || item.name,
        getUrl: (item: any) => item.name ? `/hrms/employees/${encodeURIComponent(item.name)}` : "/hrms/employees",
        getCategoryUrl: (query: string) => `/hrms/employees?search=${encodeURIComponent(query)}`,
    },
    department: {
        label: "Departemen",
        icon: Building2,
        getLabel: (item: any) => item.name,
        getDescription: (item: any) => item.company || "",
        getUrl: (item: any) => `/hrms/employees?department=${encodeURIComponent(item.name)}`,
        getCategoryUrl: (query: string) => `/hrms/employees?department=${encodeURIComponent(query)}`,
    },
    attendance: {
        label: "Kehadiran",
        icon: CalendarCheck,
        getLabel: (item: any) => item.employee_name || item.name,
        getDescription: (item: any) => [item.attendance_date, item.status].filter(Boolean).join(" · "),
        getUrl: (item: any) => {
            const empName = item.employee_name || item.employee || "";
            const highlight = item.name || empName;
            return `/hrms/attendance/list?highlight=${encodeURIComponent(highlight)}&date=all`;
        },
        getCategoryUrl: (query: string) => `/hrms/attendance/list?highlight=${encodeURIComponent(query)}&date=all`,
    },
    leave_application: {
        label: "Daftar Cuti",
        icon: CalendarDays,
        getLabel: (item: any) => item.employee_name || item.name,
        getDescription: (item: any) => [item.leave_type, item.status].filter(Boolean).join(" · "),
        getUrl: (item: any) => `/hrms/leave/applications?search=${encodeURIComponent(item.employee_name || item.name || "")}`,
        getCategoryUrl: (query: string) => `/hrms/leave/applications?search=${encodeURIComponent(query)}`,
    },
    shift_type: {
        label: "Tipe Shift",
        icon: Clock,
        getLabel: (item: any) => item.name,
        getDescription: (item: any) => [item.start_time, item.end_time].filter(Boolean).join(" – "),
        getUrl: (_item: any) => "/hrms/settings/attendance/shifts",
        getCategoryUrl: (_query: string) => "/hrms/settings/attendance/shifts",
    },
    leave_type: {
        label: "Tipe Cuti",
        icon: FileText,
        getLabel: (item: any) => item.name,
        getDescription: (item: any) => item.max_leaves_allowed ? `Maks ${item.max_leaves_allowed} hari` : "",
        getUrl: (_item: any) => "/hrms/settings/leave",
        getCategoryUrl: (_query: string) => "/hrms/settings/leave",
    },
} as const;

type CategoryKey = keyof typeof CATEGORIES;

function useDebounce<T>(value: T, delay: number): T {
    const [debounced, setDebounced] = React.useState(value);

    React.useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debounced;
}

export function GlobalSearch() {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const debouncedQuery = useDebounce(query, 300);
    const router = useRouter();
    const inputRef = React.useRef<HTMLInputElement>(null);

    // Keyboard shortcut: Ctrl+K
    React.useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "k") {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, []);

    // Focus input when dialog opens
    React.useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 50);
        } else {
            setQuery("");
        }
    }, [open]);

    const { data: searchResults, isLoading, isFetching } = useQuery({
        queryKey: ["global-search", debouncedQuery],
        queryFn: () => globalSearch(debouncedQuery),
        enabled: debouncedQuery.length >= 2,
        staleTime: 30_000,
    });

    const hasResults = searchResults && searchResults.total > 0;
    const showLoading = (isLoading || isFetching) && debouncedQuery.length >= 2;

    const handleSelect = (category: CategoryKey, item: any) => {
        const config = CATEGORIES[category];
        const url = config.getUrl(item);
        setOpen(false);
        router.push(url);
    };

    // Collect categories with results
    const categoriesWithResults: { key: CategoryKey; items: any[] }[] = [];
    if (searchResults?.results) {
        for (const [key, items] of Object.entries(searchResults.results)) {
            if (items && items.length > 0) {
                categoriesWithResults.push({ key: key as CategoryKey, items });
            }
        }
    }

    return (
        <>
            {/* Search Trigger Button */}
            <Button
                variant="outline"
                className="relative h-9 w-[280px] justify-between rounded-lg border-input bg-background px-3 text-sm text-muted-foreground shadow-none hover:bg-accent/50 transition-colors"
                onClick={() => setOpen(true)}
            >
                <div className="flex items-center gap-2 overflow-hidden">
                    <Search className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline-flex truncate">Cari employee, departemen, cuti...</span>
                    <span className="sm:hidden truncate">Cari...</span>
                </div>
                <kbd className="pointer-events-none hidden h-5 shrink-0 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
                    <Command className="h-3 w-3" />K
                </kbd>
            </Button>

            {/* Search Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="overflow-hidden p-0 sm:max-w-[550px] gap-0" showCloseButton={false} closeOnOutsideClick={true}>
                    <DialogTitle className="sr-only">Pencarian Global</DialogTitle>
                    {/* Search Input */}
                    <div className="flex items-center border-b px-4">
                        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <input
                            ref={inputRef}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Cari employee, departemen, kehadiran, cuti..."
                            className="flex h-12 w-full bg-transparent px-3 py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        {showLoading && (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                        )}
                    </div>

                    {/* Results */}
                    <ScrollArea className="max-h-[400px]">
                        {debouncedQuery.length < 2 ? (
                            <div className="py-10 text-center">
                                <p className="text-sm text-muted-foreground">
                                    Ketik minimal 2 karakter untuk mulai mencari
                                </p>
                                <div className="flex items-center justify-center gap-4 mt-4">
                                    {(Object.entries(CATEGORIES) as [CategoryKey, (typeof CATEGORIES)[CategoryKey]][]).slice(0, 4).map(([key, config]) => {
                                        const Icon = config.icon;
                                        return (
                                            <div key={key} className="flex flex-col items-center gap-1.5 text-muted-foreground/60">
                                                <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center">
                                                    <Icon className="h-4 w-4" />
                                                </div>
                                                <span className="text-[10px]">{config.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : showLoading ? (
                            <div className="py-10 flex flex-col items-center gap-2">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                <p className="text-sm text-muted-foreground">Mencari...</p>
                            </div>
                        ) : !hasResults ? (
                            <div className="py-10 text-center">
                                <p className="text-sm text-muted-foreground">
                                    Tidak ada hasil untuk &ldquo;<span className="font-medium text-foreground">{debouncedQuery}</span>&rdquo;
                                </p>
                                <p className="text-xs text-muted-foreground/70 mt-1">
                                    Coba kata kunci lain
                                </p>
                            </div>
                        ) : (
                            <div className="p-2 space-y-1">
                                {categoriesWithResults.map(({ key, items }, catIndex) => {
                                    const config = CATEGORIES[key];
                                    const Icon = config.icon;

                                    return (
                                        <div key={key}>
                                            {catIndex > 0 && <Separator className="my-1.5" />}
                                            {/* Category Header */}
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const config = CATEGORIES[key];
                                                    const url = config.getCategoryUrl(debouncedQuery);
                                                    setOpen(false);
                                                    router.push(url);
                                                }}
                                                className="w-full text-left px-3.5 py-1.5 flex items-center justify-between hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors group cursor-pointer"
                                                title={`Buka modul ${config.label}`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Icon className="h-3.5 w-3.5 text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors" />
                                                    <span className="text-xs font-semibold text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 uppercase tracking-wider transition-colors">
                                                        {config.label}
                                                    </span>
                                                    <span className="text-[10px] text-zinc-500 bg-zinc-100 dark:bg-zinc-800 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-700 rounded-full px-1.5 py-0.5 transition-colors">
                                                        {items.length}
                                                    </span>
                                                </div>
                                                <span className="text-[11px] text-[#CD4849] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                                                    Buka Modul →
                                                </span>
                                            </button>

                                            {/* Items */}
                                            {items.map((item, idx) => (
                                                <button
                                                    key={item.name || idx}
                                                    className="w-full text-left px-3.5 py-2.5 my-1 rounded-lg border border-transparent hover:border-[#CD4849]/50 hover:bg-zinc-100/90 dark:hover:bg-zinc-800/90 text-zinc-800 dark:text-zinc-200 transition-all cursor-pointer flex items-center gap-3 group outline-none hover:shadow-sm relative overflow-hidden"
                                                    onClick={() => handleSelect(key, item)}
                                                >
                                                    {/* Left indicator bar on hover */}
                                                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-[#CD4849] rounded-r opacity-0 group-hover:opacity-100 transition-opacity" />

                                                    <div className="h-8 w-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 group-hover:bg-[#CD4849] group-hover:text-white dark:group-hover:bg-[#CD4849] dark:group-hover:text-white flex items-center justify-center shrink-0 transition-all shadow-none group-hover:shadow-sm">
                                                        <Icon className="h-4 w-4 text-zinc-500 dark:text-zinc-400 group-hover:text-white dark:group-hover:text-white transition-colors" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm font-medium truncate text-zinc-900 dark:text-zinc-100 group-hover:text-[#CD4849] dark:group-hover:text-red-400 font-semibold transition-colors">
                                                            {config.getLabel(item)}
                                                        </p>
                                                        {config.getDescription(item) && (
                                                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate group-hover:text-zinc-700 dark:group-hover:text-zinc-300 transition-colors">
                                                                {config.getDescription(item)}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-[#CD4849] dark:text-red-400 text-xs font-semibold shrink-0 bg-red-50 dark:bg-red-950/60 px-2 py-0.5 rounded border border-red-200/50 dark:border-red-900/50">
                                                        <span>Buka</span>
                                                        <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </ScrollArea>

                    {/* Footer */}
                    <div className="border-t px-4 py-2 flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                                <kbd className="rounded border bg-muted px-1 py-0.5 text-[10px]">↑↓</kbd>
                                Navigasi
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="rounded border bg-muted px-1 py-0.5 text-[10px]">Enter</kbd>
                                Buka
                            </span>
                            <span className="flex items-center gap-1">
                                <kbd className="rounded border bg-muted px-1 py-0.5 text-[10px]">Esc</kbd>
                                Tutup
                            </span>
                        </div>
                        {hasResults && (
                            <span>{searchResults.total} hasil</span>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
