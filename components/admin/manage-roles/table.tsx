import { Role } from "@/app/(protected)/admin/manage-roles/page";
import { Button } from "@/components/ui/button";
import { CompiledFilters, DataTableServer, SearchColumnKey } from "@/components/ui/data-table-server";
import { createColumnHelper, OnChangeFn, PaginationState } from "@tanstack/react-table";
import { useState } from "react";
import DeleteRoleModal from "./delete-modal";
import { useRouter } from "next/navigation";

export default function ManageRolesTable({
    data,
    loading,
    pageCount,
    rowCount,
    pagination,
    onPaginationChange,
    searchColumnKey,
    onFiltersChange,
}: {
    data: Role[];
    loading: boolean;
    pageCount: number;
    rowCount: number;
    pagination: PaginationState;
    onPaginationChange: OnChangeFn<PaginationState>;
    searchColumnKey: SearchColumnKey;
    onFiltersChange: (filters: CompiledFilters) => void;
}) {
    const router = useRouter();
    const [openDelete, setOpenDelete] = useState<boolean>(false);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);
    const columnHelper = createColumnHelper<Role>();

    const columns = [
        columnHelper.accessor("name", {
            header: "Name",
            cell: (column) => column.getValue(),
        }),
        columnHelper.accessor("display_name", {
            header: "Display Name",
            cell: (column) => column.getValue(),
        }),
        columnHelper.accessor("type", {
            header: "Type",
            cell: (column) => column.getValue(),
        }),
        columnHelper.accessor("description", {
            header: "Description",
            cell: (column) => column.getValue(),
        }),
        columnHelper.accessor("guard_name", {
            header: "Guard Name",
            cell: (column) => column.getValue(),
        }),
        columnHelper.accessor("id", {
            id: "action",
            header: "Action",
            cell: (column) => {
                const role = column.row.original;

                return (
                    <div className="flex gap-4">
                        <Button
                            onClick={() => {
                                router.push(`/admin/manage-roles/edit/${role.id}`);
                            }}
                        >
                            Ubah
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                setSelectedRole(role);
                                setOpenDelete(true);
                            }}
                        >
                            Hapus
                        </Button>
                    </div>
                );
            },
        }),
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
                onFiltersChange={onFiltersChange}
            />
            <DeleteRoleModal
                open={openDelete}
                onOpenChange={setOpenDelete}
                role={selectedRole}
            />
        </>
    );
}