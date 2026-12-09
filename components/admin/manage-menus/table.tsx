"use client";

import { Menu } from "@/app/(protected)/admin/manage-menus/page";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    ColumnDef,
    ExpandedState,
    flexRender,
    getCoreRowModel,
    getExpandedRowModel,
    useReactTable,
} from "@tanstack/react-table";
import { ChevronRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DeleteMenuModal from "./delete-modal";
import * as LucideIcons from "lucide-react";

interface ManageMenusTableProps {
    data: Menu[];
    loading: boolean;
}

export default function ManageMenusTable({ data, loading }: ManageMenusTableProps) {
    const router = useRouter();
    const [expanded, setExpanded] = useState<ExpandedState>({});
    const [openDelete, setOpenDelete] = useState<boolean>(false);
    const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);

    const columns: ColumnDef<Menu>[] = [
        {
            accessorKey: "title",
            header: "Judul Menu",
            cell: ({ row }) => {
                return (
                    <div
                        className="flex items-center gap-2 cursor-pointer"
                        style={{ paddingLeft: `${row.depth * 20}px` }}
                        onClick={() => row.toggleExpanded()}
                    >
                        {row.getCanExpand() ? (
                            <ChevronRight
                                className={`h-4 w-4 transition-transform ${row.getIsExpanded() ? "rotate-90" : ""
                                    }`}
                            />
                        ) : (
                            <div className="h-4 w-4" />
                        )}
                        <span className="font-medium">{row.original.title}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: "name",
            header: "Nama Internal",
        },
        {
            accessorKey: "icon",
            header: "Icon",
            cell: ({ getValue }) => {
                const iconName = getValue<string>();
                if (!iconName) return "-";

                // Dynamically access the icon from lucide-react
                const IconComponent = LucideIcons[iconName as keyof typeof LucideIcons] as LucideIcons.LucideIcon;

                return IconComponent ? <IconComponent className="h-4 w-4" /> : iconName;
            },
        },
        {
            accessorKey: "module",
            header: "Module",
            cell: ({ getValue }) => getValue() || "-",
        },
        {
            header: "Route",
            accessorFn: (row) => row.route?.data?.path || "-",
            cell: ({ getValue }) => <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">{getValue() as string}</code>,
        },
        {
            accessorKey: "order",
            header: "Urutan",
        },
        {
            id: "actions",
            header: "Aksi",
            cell: ({ row }) => {
                const menu = row.original;
                return (
                    <div className="flex gap-4">
                        <Button
                            variant="outline"
                            onClick={() => router.push(`/admin/manage-menus/edit/${menu.id}`)}
                        >
                            Ubah
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                setSelectedMenu(menu);
                                setOpenDelete(true);
                            }}
                        >
                            Hapus
                        </Button>
                    </div>
                );
            },
        },
    ];

    // eslint-disable-next-line react-hooks/incompatible-library
    const table = useReactTable({
        data,
        columns,
        state: {
            expanded,
        },
        onExpandedChange: setExpanded,
        getSubRows: (row) => row.children?.data,
        getCoreRowModel: getCoreRowModel(),
        getExpandedRowModel: getExpandedRowModel(),
    });

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => (
                                    <TableHead key={header.id}>
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                header.column.columnDef.header,
                                                header.getContext()
                                            )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    Tidak ada data menu.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <DeleteMenuModal
                open={openDelete}
                onOpenChange={setOpenDelete}
                menu={selectedMenu}
            />
        </>
    );
}
