import { Permission } from "@/app/(protected)/admin/manage-permissions/page";
import { Button } from "@/components/ui/button";
import { CompiledFilters, DataTableServer, SearchColumnKey } from "@/components/ui/data-table-server";
import { ColumnDef, OnChangeFn, PaginationState } from "@tanstack/react-table";
import { useState } from "react";
import DeletePermissionModal from "./delete-modal";
import EditPermissionModal from "./edit-modal";

export default function ManagePermissionsTable({
    data,
    loading,
    pageCount,
    rowCount,
    pagination,
    onPaginationChange,
    searchColumnKey,
    onFilterChange,
}: {
    data: Permission[];
    loading: boolean;
    pageCount: number;
    rowCount: number;
    pagination: PaginationState;
    onPaginationChange: OnChangeFn<PaginationState>;
    searchColumnKey: SearchColumnKey;
    onFilterChange: (filters: CompiledFilters) => void;
}) {
    const [openDelete, setOpenDelete] = useState<boolean>(false);
    const [openEdit, setOpenEdit] = useState<boolean>(false);
    const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);

    const columns: ColumnDef<Permission>[] = [
        {
            accessorKey: "name",
            header: "Name",
        },
        {
            accessorKey: "display_name",
            header: "Display Name",
        },
        {
            accessorKey: "description",
            header: "Description",
        },
        {
            accessorKey: "guard_name",
            header: "Guard Name",
        },
        {
            accessorKey: "id",
            id: "action",
            header: "Action",
            cell: (column) => {
                const permission = column.row.original;

                return (
                    <div className="flex gap-4">
                        <Button
                            onClick={() => {
                                setSelectedPermission(permission);
                                setOpenEdit(true);
                            }}
                        >
                            Ubah
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                setSelectedPermission(permission);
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
    return (
        <>
            <DataTableServer
                columns={columns}
                data={data}
                loading={loading}
                pageCount={pageCount}
                rowCount={rowCount}
                pagination={pagination}
                onPaginationChange={onPaginationChange}
                searchColumnKey={searchColumnKey}
                onFiltersChange={onFilterChange}
            />
            <DeletePermissionModal
                open={openDelete}
                onOpenChange={setOpenDelete}
                permission={selectedPermission}
            />
            <EditPermissionModal
                open={openEdit}
                onOpenChange={setOpenEdit}
                permission={selectedPermission}
            />
        </>
    );
}
