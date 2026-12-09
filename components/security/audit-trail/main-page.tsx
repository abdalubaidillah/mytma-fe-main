"use client";

import { useQuery } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useRef, useEffect } from "react";
import { format } from "date-fns";
import { toast } from "sonner";

import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Eye } from "lucide-react";

import useProfile from "@/hooks/zustand/use-profile";

const useAuditTrailQuery = (pageIndex: number, pageSize: number, tableFilters?: any) =>
    useQuery({
        queryKey: ["audit-trail", pageIndex, pageSize, tableFilters],
        queryFn: async () => {
            const page = pageIndex + 1;
            const searchParts: string[] = [];
            
            const searchBarCols = tableFilters?.searchColumn || [];

            if (tableFilters?.search && searchBarCols.length > 0) {
                const orGroup = searchBarCols
                    .map((col: string) => `${col}:${tableFilters.search}`)
                    .join(",");
                
                if (orGroup) searchParts.push(orGroup);
            }

            if (tableFilters?.filters) {
                Object.entries(tableFilters.filters).forEach(([key, val]) => {
                    if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
                        return;
                    }
                    
                    if (searchBarCols.includes(key)) {
                        return;
                    }

                    if (Array.isArray(val)) {
                        searchParts.push(`${key}:${val.join(",")}`);
                    } else {
                        searchParts.push(`${key}:${val}`);
                    }
                });
            }

            const queryStr = searchParts.join(";");
            const searchQuery = queryStr ? `&search=${queryStr}&searchJoin=and` : "";

            const res = await fetch(
                (process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") +
                `/api/v1/audit-trail?page=${page}&limit=${pageSize}&orderBy=created_at&sortedBy=desc${searchQuery}`
            );
            
            if (!res.ok) throw await res.json();
            return res.json();
        },
        placeholderData: (prev) => prev,
    });

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex flex-col sm:flex-row sm:items-start py-3 border-b last:border-0">
        <span className="text-sm font-medium text-muted-foreground sm:w-1/3 shrink-0">
            {label}
        </span>
        <div className="text-sm text-foreground sm:w-2/3 break-words">
            {value}
        </div>
    </div>
);

const formatLabel = (key: string) => {
    if (key === "created_date" || key === "created_at") return "Timestamp";
    if (key === "id") return "ID";
    return key
        .split('.')
        .pop()!
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
};

const AuditDetailAction = ({ rowData }: { rowData: any }) => {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                    <Eye className="mr-2 h-4 w-4" />
                    View Details
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Change Details</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col w-full max-h-[60vh] overflow-y-auto pr-2">
                    {Object.entries(rowData)
                        .filter(([key]) => key.toLowerCase() !== "type" && key.toLowerCase() !== "id")
                        .map(([key, value]) => {
                            let displayValue: React.ReactNode = "N/A";

                            if (value === null || value === undefined || value === "") {
                                displayValue = "N/A";
                            } else if (typeof value === "object") {
                                const isEmpty = Object.keys(value).length === 0;
                                displayValue = isEmpty ? (
                                    <span className="text-muted-foreground">None</span>
                                ) : (
                                    <pre className="text-xs whitespace-pre-wrap font-mono">
                                        {JSON.stringify(value, null, 2)}
                                    </pre>
                                );
                            } else if (key.includes("date") || key.includes("_at")) {
                                try {
                                    displayValue = format(new Date(value as string), "dd MMM yyyy, HH:mm:ss");
                                } catch (e) {
                                    displayValue = String(value);
                                }
                            } else {
                                displayValue = String(value);
                            }

                            return (
                                <DetailRow 
                                    key={key} 
                                    label={formatLabel(key)} 
                                    value={displayValue} 
                                />
                            );
                        })}
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default function AuditTrailPage() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [filters, setFilters] = useState<any>({});

    const {
        data,
        isLoading,
        isError,
        isFetching,
    } = useAuditTrailQuery(pagination.pageIndex, pagination.pageSize, filters);

    const logs = Array.isArray(data?.data) ? data?.data : [];
    const meta = Object(data?.meta) ? data?.meta : {};

    const { isLoading: profileLoading, hasHydrated } = useProfile();
    const loading = profileLoading || !hasHydrated;
    const tableLoading = loading || isLoading || isFetching;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Loading audit trails...", { id: "logs-loading" });
            return;
        }

        if (isError) {
            toast.error("Failed to load audit trails", { id: "logs-loading" });
            return;
        }

        toast.dismiss("logs-loading");
    }, [tableLoading, isError]);

    const debounceRef = useRef<NodeJS.Timeout | null>(null);

    const onFiltersChange = (newFilters: any) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            setFilters(newFilters);
        }, 1000);
    };

    const columns: ColumnDef<any>[] = [
        {
            accessorKey: "created_date",
            id: "created_at",
            meta: { title: "Timestamp" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Timestamp" />
            ),
            cell: ({ row }) => {
                const dateVal = row.original.created_date || row.original.created_at;
                if (!dateVal) return "N/A";
                return format(new Date(dateVal), "dd MMM yyyy, HH:mm:ss");
            },
        },
        {
            accessorKey: "actor",
            id: "actor.name",
            meta: { title: "Actor" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Actor" />
            ),
            cell: ({ row }) => {
                return <span className="font-medium">{row.original.actor || "System"}</span>;
            },
        },
        {
            accessorKey: "event_type",
            id: "event_type",
            meta: { title: "Event" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Event" />
            ),
            cell: ({ row }) => {
                const event = row.original.event_type;
                const getVariant = () => {
                    if (event?.toLowerCase().includes("delete") || event?.toLowerCase().includes("ban")) return "destructive";
                    if (event?.toLowerCase().includes("create") || event?.toLowerCase().includes("enable")) return "default";
                    return "secondary";
                };

                return <Badge variant={getVariant()}>{event}</Badge>;
            },
        },
        {
            accessorKey: "entity_type",
            id: "entity_type",
            meta: { title: "Type" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Type" />
            ),
            cell: ({ row }) => {
                return <span>{row.original.entity_type || "N/A"}</span>;
            },
        },
        {
            accessorKey: "target",
            id: "targetUser.name",
            meta: { title: "Target" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Target" />
            ),
            cell: ({ row }) => {
                return <span>{row.original.target || "N/A"}</span>;
            },
        },
        {
            id: "changes",
            meta: { title: "Changes" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Changes" />
            ),
            cell: ({ row }) => {
                const changes = row.original.changes;
                const hasChanges = changes && Object.keys(changes).length > 0;
                
                if (!hasChanges) {
                    return <span className="text-muted-foreground text-sm">None</span>;
                }

                const changedKeys = Object.keys(changes).join(", ");
                
                return (
                    <span 
                        className="truncate max-w-[200px] inline-block text-sm" 
                        title={changedKeys}
                    >
                        {changedKeys}
                    </span>
                );
            },
        },
        {
            id: "actions",
            meta: { title: "Actions" },
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Actions" />
            ),
            cell: ({ row }) => <AuditDetailAction rowData={row.original} />,
        },
    ];

    const filterOptions = [
        {
            key: "actor.name", 
            title: "Actor",
            type: "search",
        },
        {
            key: "targetUser.name",
            title: "Target",
            type: "search",
        },
        {
            key: "created_at",
            title: "Timestamp",
            type: "date",
        }
    ];

    return (
        <div className="w-full space-y-4">
            <DataTableServer
                columns={columns}
                data={logs}
                loading={tableLoading}
                pageCount={meta?.pagination?.total_pages}
                rowCount={meta?.pagination?.total}
                pagination={pagination}
                onPaginationChange={setPagination}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["entity_type"], 
                    label: ["Type"],
                }}
                filter={filterOptions}
                onFiltersChange={onFiltersChange}
            />
        </div>
    );
}