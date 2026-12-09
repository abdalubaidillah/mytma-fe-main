"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
    type Column,
    type ColumnDef,
    type SortingState,
    type VisibilityState,
    type PaginationState,
    type OnChangeFn,
    type ColumnFiltersState,
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";

import { DataTableViewOptions } from "./data-table-view-options";
import { DataTablePagination } from "./data-table-pagination";
import { DataTableFacetedFilter } from "./data-table-faceted-filter";
import { Spinner } from "./spinner";
import { cn } from "@/lib/utils";

export type CompiledFilters = {
    search?: string;
    searchType: "global" | "column";
    searchColumn?: string[];
    filters: Record<string, unknown>;
};

export type SearchColumnKey = {
    type: "global" | "column";
    columnKey?: string | string[];
    label?: string | string[];
};

interface DataTableServerProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
    loading?: boolean;
    pageCount: number;
    rowCount: number;
    pagination: PaginationState;
    searchColumnKey?: SearchColumnKey;
    filter?: {
        key: string;
        title: string;
        type?: string;
        options?: {
            label: string;
            value: string | number | boolean;
            icon?: React.ComponentType<{ className?: string; }>;
        }[];
    }[];
    onPaginationChange: OnChangeFn<PaginationState>;
    onFiltersChange?: (filters: CompiledFilters) => void;
    rowSelection?: Record<string, boolean>;
    onRowSelectionChange?: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    initialColumnFilters?: ColumnFiltersState;
    initialColumnVisibility?: VisibilityState;
    toolbarContent?: React.ReactNode;
    toolbarClassName?: string;
    getRowClassName?: (record: TData) => string | undefined;
    showSearch?: boolean;
}

function DataTableDateFilter<TData, TValue>({
    column,
    title,
}: {
    column: Column<TData, TValue>;
    title: string;
}) {
    const value = column.getFilterValue() as string | undefined;
    const date = value ? new Date(value) : undefined;

    const handleSelect = (selectedDate: Date | undefined) => {
        if (selectedDate) {
            column.setFilterValue(format(selectedDate, "yyyy-MM-dd"));
        } else {
            column.setFilterValue(undefined);
        }
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className={cn(
                        "h-8 border-dashed",
                        !date && "text-muted-foreground"
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>{title}</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    mode="single"
                    selected={date}
                    onSelect={handleSelect}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    );
}

function DataTableSearchFilter<TData, TValue>({
    column,
    title,
}: {
    column: Column<TData, TValue>;
    title: string;
}) {
    const columnFilterValue = column.getFilterValue() as string;

    return (
        <Input
            placeholder={`Search ${title}...`}
            value={columnFilterValue ?? ""}
            onChange={(event) => column.setFilterValue(event.target.value)}
            className="h-8 w-[150px] lg:w-[200px]"
        />
    );
}

export function DataTableServer<TData, TValue>({
    columns,
    data,
    loading = false,
    pageCount,
    rowCount,
    pagination,
    searchColumnKey,
    filter,
    onPaginationChange,
    onFiltersChange,
    rowSelection: externalRowSelection,
    onRowSelectionChange: externalOnRowSelectionChange,
    initialColumnFilters,
    initialColumnVisibility,
    toolbarContent,
    toolbarClassName,
    getRowClassName,
    showSearch = true,
}: DataTableServerProps<TData, TValue>) {
    const [globalFilter, setGlobalFilter] = useState<string | number | readonly string[] | undefined>("");
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(initialColumnVisibility ?? {});

    const [internalRowSelection, setInternalRowSelection] = useState({});
    const rowSelection = externalRowSelection !== undefined ? externalRowSelection : internalRowSelection;
    const setRowSelection = externalOnRowSelectionChange || setInternalRowSelection as any;

    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>(initialColumnFilters ?? []);

    useEffect(() => {
        if (initialColumnFilters) {
            setColumnFilters(initialColumnFilters);
        }
    }, [initialColumnFilters]);

    const isMounted = useRef(false);
    const lastCompiled = useRef<ReturnType<typeof compileFilters> | null>(null);

    const table = useReactTable({
        data,
        columns,
        pageCount,
        rowCount,
        state: {
            sorting,
            columnVisibility,
            rowSelection,
            pagination,
            globalFilter,
            columnFilters,
        },
        enableRowSelection: true,
        manualPagination: true,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onColumnVisibilityChange: setColumnVisibility,
        onPaginationChange: onPaginationChange,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        globalFilterFn: "includesString",
        onGlobalFilterChange: setGlobalFilter,
        defaultColumn: {
            filterFn: (row, id, filterValue) => {
                if (!filterValue) return true;

                const cell = String(row.getValue(id)).toLowerCase();

                if (typeof filterValue === "string") {
                    return cell.includes(filterValue.toLowerCase());
                }

                const { text, values } = filterValue as {
                    text?: string;
                    values?: (string | number)[];
                };

                if (text && !cell.includes(text.toLowerCase())) return false;
                if (values?.length && !values.includes(row.getValue(id))) return false;

                return true;
            }
        },
        onColumnFiltersChange: setColumnFilters,
    });

    const isColumnSearch = searchColumnKey?.type === "column";

    const columnKeys = useMemo(() => {
        const key = searchColumnKey?.columnKey;
        if (Array.isArray(key)) return key.slice(0, 2);
        if (key) return [key];
        return [];
    }, [searchColumnKey?.columnKey]);

    const searchColumns = isColumnSearch
        ? columnKeys
            .map((key) => table.getColumn(key))
            .filter((col): col is Column<TData, TValue> => !!col)
        : [];

    const searchValue = isColumnSearch
        ? (columnFilters.find((f) => f.id === columnKeys[0])?.value as string) ?? ""
        : (globalFilter as string) ?? "";

    const placeholder = useMemo(() => {
        if (!isColumnSearch) return "Search...";

        if (Array.isArray(searchColumnKey?.label)) {
            return `Search ${searchColumnKey.label.join(" or ")}...`;
        }

        if (searchColumnKey?.label) {
            return `Search ${searchColumnKey.label}...`;
        }

        return "Search...";
    }, [isColumnSearch, searchColumnKey?.label]);

    const compileFilters = useCallback((): CompiledFilters => {
        const filters: Record<string, unknown> = {};

        columnFilters.forEach((f) => {
            filters[f.id] = f.value;
        });

        return {
            search: searchValue,
            searchType: isColumnSearch ? "column" : "global",
            searchColumn: isColumnSearch ? columnKeys : undefined,
            filters,
        };
    }, [columnFilters, searchValue, isColumnSearch, columnKeys]);

    useEffect(() => {
        if (!onFiltersChange) return;

        if (!isMounted.current) {
            isMounted.current = true;
            return;
        }

        const compiled = compileFilters();
        const last = lastCompiled.current;
        if (!last || JSON.stringify(compiled) !== JSON.stringify(last)) {
            lastCompiled.current = compiled;
            onFiltersChange(compiled);
        }
    }, [onFiltersChange, compileFilters]);

    return (
        <div>
            <div className={cn("flex items-center gap-2 py-4", toolbarClassName)}>
                {showSearch && (
                    <Input
                        placeholder={placeholder}
                        value={searchValue}
                        onChange={(e) => {
                            const value = e.target.value;

                            if (!value) {
                                searchColumns.forEach((col) => col?.setFilterValue(undefined));
                                table.setGlobalFilter("");
                                return;
                            }

                            if (isColumnSearch && searchColumns.length) {
                                searchColumns.forEach((col) => col?.setFilterValue(value));
                                table.setGlobalFilter("");
                                return;
                            }

                            table.setGlobalFilter(value);
                        }}
                        className="h-8 max-w-sm"
                    />
                )}

                {toolbarContent}

                {filter
                    ? filter.map((x) => {
                        const column = table.getColumn(x.key);
                        if (!column) return null;

                        if (x.type === "date") {
                            return (
                                <DataTableDateFilter
                                    key={x.key}
                                    column={column}
                                    title={x.title}
                                />
                            );
                        }

                        if (x.type === "search") {
                            return (
                                <DataTableSearchFilter
                                    key={x.key}
                                    column={column}
                                    title={x.title}
                                />
                            );
                        }

                        return (
                            <DataTableFacetedFilter
                                key={x.key}
                                column={column}
                                title={x.title}
                                type={x.type}
                                options={x.options ?? []}
                            />
                        );
                    })
                    : null}
                <DataTableViewOptions table={table} />
            </div>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext(),
                                                )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                    className={getRowClassName ? getRowClassName(row.original) : undefined}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (loading ? (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    <div className="w-full flex justify-center gap-2 items-center">
                                        <Spinner />
                                        Loading
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    No results.
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <div className="py-4">
                <DataTablePagination table={table} />
            </div>
        </div>
    );
}