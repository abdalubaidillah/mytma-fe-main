"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import Link from "next/link";
import { toast } from "sonner";
import { useEffect, useState, useRef } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { DataTableServer } from "@/components/ui/data-table-server";
import { DataTableColumnHeader } from "@/components/ui/data-table-column-header";
import {
    PenIcon,
    PlusIcon,
    TrashIcon,
    RefreshCcwIcon,
    Ban,
    Smartphone,
    CheckCircle2
} from "lucide-react";

import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

import { Skeleton } from "@/components/ui/skeleton";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";


import useProfile from "@/hooks/zustand/use-profile";
import { Spinner } from "@/components/ui/spinner";


const useUsersQuery = (pageIndex: number, pageSize: number, tableFilters?: any) =>
    useQuery({
        queryKey: ["users-list", pageIndex, pageSize, tableFilters],
        queryFn: async () => {
            const page = pageIndex + 1;

            let searchBar = "";
            if (tableFilters?.search && tableFilters?.searchType === "column") {
                searchBar = tableFilters.searchColumn
                    .map((col: string) => `${col}:${tableFilters.filters[col]}`)
                    .join(";");
            }

            const otherFilters = Object.entries(tableFilters?.filters || {})
                .filter(([key]) => !tableFilters.searchColumn?.includes(key))
                .map(([key, val]) => {
                    if (Array.isArray(val) && val.length > 0) {
                        return `${key}:${val.join(",")}`;
                    }
                    return `${key}:${val}`;
                })
                .join(";");

            const queryStr = [searchBar, otherFilters]
                .filter(Boolean)
                .join(";");

            const searchQuery = queryStr ? `&search=${queryStr}` : "";

            const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/users?page=${page}&limit=${pageSize}&include=roles${searchQuery}`);
            if (!res.ok) throw await res.json();
            return res.json();
        },
        placeholderData: (prev) => prev,
    });



export default function MainUserPage() {
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    })
    const [filters, setFilters] = useState<any>({})

    const queryClient = useQueryClient();

    const {
        data,
        isLoading,
        isError,
        isFetching,
        refetch: refetchUsers,
    } = useUsersQuery(pagination.pageIndex, pagination.pageSize, filters)

    const users = Array.isArray(data?.data) ? data?.data : [];

    const meta = Object(data?.meta) ? data?.meta : {};


    const useToggleMfaMutation = () =>
        useMutation({
            mutationFn: async ({
                userId,
                enabled,
            }: {
                userId: string;
                enabled: boolean;
            }) => {
                const url = enabled
                    ? `/api/v1/users/${userId}/disable-mfa`
                    : `/api/v1/users/${userId}/enable-mfa`;

                const res = await fetch(url, {
                    method: "PATCH",
                });

                if (!res.ok) {
                    const err = await res.json();
                    throw err;
                }

                return res.json();
            },
            onMutate: ({ enabled }) => {
                const toastId = toast.loading(
                    enabled ? "Disabling MFA..." : "Enabling MFA..."
                )
                return { toastId }
            },

            onSuccess: (_, __, context) => {
                toast.success("MFA updated", { id: context?.toastId })
                queryClient.invalidateQueries({
                    queryKey : ['users-list']
                });
            },

            onError: (_, __, context) => {
                toast.error("Failed to update MFA", { id: context?.toastId })
            },
        });

    const useResetMfaMutation = () =>
        useMutation({
            mutationFn: async (userId: string) => {
                const res = await fetch(
                    `/api/v1/users/${userId}/reset-mfa`,
                    {
                        method: "PATCH",
                    }
                );

                if (!res.ok) {
                    const err = await res.json();
                    throw err;
                }

                return res.json();
            },

            onMutate: () => {
                const toastId = toast.loading("Resetting MFA...")
                return { toastId }
            },

            onSuccess: (_, __, context) => {
                toast.success("MFA reset", { id: context?.toastId })
                refetchUsers();
            },

            onError: (_, __, context) => {
                toast.error("Failed to reset MFA", { id: context?.toastId })
            },
        });



    const useBanUnbanUserMutation = () =>
        useMutation({
            mutationFn: async ({
                userId,
                banned,
            }: {
                userId: string;
                banned: boolean;
            }) => {
                const endpoint = banned
                    ? `/api/v1/users/${userId}/ban`
                    : `/api/v1/users/${userId}/unban`;

                const res = await fetch(endpoint, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                });

                if (!res.ok) {
                    const err = await res.json();
                    throw err;
                }

                return res.json();
            },


            onMutate: ({ banned }) => {
                const toastId = toast.loading(
                    banned ? "Banning user..." : "Unbanning user..."
                )
                return { toastId }
            },

            onSuccess: (_, variables, context) => {
                toast.success(
                    variables.banned ? "User banned" : "User unbanned",
                    { id: context?.toastId }
                )
                refetchUsers();
            },

            onError: (_, __, context) => {
                toast.error("Failed to update user status", {
                    id: context?.toastId,
                })
            },
        });


    const useDeleteUserMutation = () =>
        useMutation({
            mutationFn: async (userId: string) => {
                const res = await fetch((process.env.NEXT_PUBLIC_BASE_PATH ? `/${process.env.NEXT_PUBLIC_BASE_PATH}` : "") + `/api/v1/users/${userId}`, {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                });

                const isAllowed = res.ok || res.status === 200 || res.status === 204;

                console.log(res)

                if (!isAllowed) {
                    const err = await res.json();
                    throw err;
                }

                return true;
            },
            onMutate: () => {
                const toastId = toast.loading("Deleting user...")
                return { toastId }
            },

            onSuccess: (_, __, context) => {
                toast.success("User deleted", { id: context?.toastId })
                // refetchUsers();
                queryClient.invalidateQueries({
                    queryKey : ['users-list']
                });
            },

            onError: (_, __, context) => {
                toast.error("Failed to delete user", { id: context?.toastId })
            },
        });

    const { isLoading: profileLoading, hasHydrated } = useProfile();
    const mResetMfa = useResetMfaMutation();
    const mSetStatus = useBanUnbanUserMutation();
    const mToggleMfa = useToggleMfaMutation();

    const mDeleteUser = useDeleteUserMutation();

    const loading = profileLoading || !hasHydrated;

    const tableLoading =
        loading ||
        isLoading ||
        isFetching

    const actionLoading =
        mToggleMfa.isPending ||
        mResetMfa.isPending ||
        mSetStatus.isPending ||
        mDeleteUser.isPending

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Loading users...", { id: "users-loading" })
            return
        }

        if (isError) {
            toast.error("Failed to load users", { id: "users-loading" })
            return
        }

        toast.dismiss("users-loading")
    }, [tableLoading, isError])



    const debounceRef = useRef<NodeJS.Timeout | null>(null)

    const onFiltersChange = (filters: any) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
        }

        debounceRef.current = setTimeout(() => {
            setFilters(filters)
        }, 1000)
    }


    const columns: ColumnDef<any>[] = [
        {
            accessorKey: "name",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Name" />
            ),
        },
        {
            accessorKey: "email",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Email" />
            ),
        },
        {
            accessorKey: "roles",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Roles" />
            ),
            cell: ({ row }) => {
                const roles = row.original.roles?.data || [];

                const maxVisible = 2;
                const visibleRoles = roles.slice(0, maxVisible).map((r: any) => r.name);
                const extraCount = roles.length - maxVisible;

                const tooltipContent = roles.filter((r: any) => !visibleRoles.includes(r.name))

                return (
                    <>
                        {roles.length > 0 ? (
                            roles.map(
                                (role: any, index: number) => {
                                    if (index < maxVisible) {
                                        return (
                                            <Badge
                                                key={role.id}
                                                variant="outline"
                                                className="mr-1 mb-1 rounded-sm px-1 font-normal cursor-default"
                                            >
                                                <span
                                        className={`h-2 w-2 rounded-full bg-black dark:bg-white dark:bg-slate-950 mr-1`}
                                    />
                                                {role.display_name}
                                            </Badge>
                                        );
                                    } else if (index === maxVisible) {
                                        return (
                                            <TooltipProvider
                                                key={role.id}
                                            >
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Badge variant="secondary" className="gap-2 cursor-default">
                                                            {`+${extraCount}`}
                                                        </Badge>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="bottom">
                                                        <ul className="space-y-1">

                                                            <p className="py-1">Other role(s):</p>
                                                            {tooltipContent.map((role: any) => (
                                                                <li
                                                                    key={role.id}
                                                                    className="py-0.5 rounded hover:bg-gray-700 dark:hover:bg-gray-100 cursor-default"
                                                                >
                                                                    {role.display_name}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )
                                    }
                                }
                            )
                        ) : (
                            <span className="text-muted-foreground">No Assigned Role</span>
                        )}
                    </>
                );
            },

        },
        {
            accessorKey: "mfa_enabled",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="MFA" />
            ),
            cell: ({ row }) => {
                const enabled = row.original.mfa_enabled

                return (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Badge variant="outline" className="cursor-default gap-2">
                                    <span
                                        className={`h-2 w-2 rounded-full ${enabled ? "bg-emerald-500" : "bg-muted-foreground"
                                            }`}
                                    />
                                    {enabled ? "Enabled" : "Disabled"}
                                </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                                {enabled
                                    ? `Multi-factor authentication is enabled for ${row.original.name ? row.original.name : row.original.email}`
                                    : `Multi-factor authentication is disabled for ${row.original.name ? row.original.name : row.original.email}`}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                )
            },
        },

        {
            accessorKey: "banned",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Status" />
            ),
            cell: ({ row }) => {
                const banned = row.original.banned

                return (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Badge variant="outline" className="cursor-default gap-2">
                                    <span
                                        className={`h-2 w-2 rounded-full ${banned ? "bg-red-500" : "bg-emerald-500"
                                            }`}
                                    />
                                    {banned ? "Banned" : "Active"}
                                </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                                {banned
                                    ? `User is banned and cannot log in for ${row.original.name ? row.original.name : row.original.email}`
                                    : `User is active for ${row.original.name ? row.original.name : row.original.email}`}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                )
            },
        },
        {
            id: "actions",
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Actions" />
            ),
            cell: ({ row }) => {
                const user = row.original
                const isActive = !user.banned

                return (
                    <TooltipProvider>
                        <DropdownMenu>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" disabled={tableLoading || actionLoading}>
                                            <MoreVertical />
                                        </Button>
                                    </DropdownMenuTrigger>
                                </TooltipTrigger>
                                <TooltipContent>Actions for {user.name ? user.name : user.email}</TooltipContent>
                            </Tooltip>

                            <DropdownMenuContent align="end" className="w-48">

                                <DropdownMenuItem asChild disabled={tableLoading || actionLoading}>
                                    <Link href={`/admin/manage-users/edit/${user.id}`}>
                                        <PenIcon className="mr-2 h-4 w-4" />
                                        Edit
                                    </Link>
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />

                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={tableLoading || actionLoading}>
                                            <Smartphone className="mr-2 h-4 w-4 text-muted-foreground" />
                                            {user.mfa_enabled ? "Disable MFA" : "Enable MFA"}
                                        </DropdownMenuItem>

                                    </AlertDialogTrigger>

                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>
                                                {user.mfa_enabled ? "Disable MFA" : "Enable MFA"} for {user.name}?
                                            </AlertDialogTitle>
                                            <AlertDialogDescription>
                                                {user.mfa_enabled
                                                    ? "User will be able to log in without MFA."
                                                    : "User will be required to use MFA."}
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>

                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={() =>
                                                    mToggleMfa.mutate(
                                                        { userId: user.id, enabled: user.mfa_enabled }
                                                    )
                                                }
                                            >
                                                Confirm
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>

                                {user.mfa_enabled && (
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={tableLoading || actionLoading}>
                                                <RefreshCcwIcon className="mr-2 h-4 w-4" />
                                                Reset MFA
                                            </DropdownMenuItem>
                                        </AlertDialogTrigger>

                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>
                                                    Reset MFA for {user.name}?
                                                </AlertDialogTitle>
                                            </AlertDialogHeader>

                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() =>
                                                        mResetMfa.mutate(user.id)
                                                    }
                                                >
                                                    Reset
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                )}

                                <DropdownMenuSeparator />

                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem
                                            onSelect={(e) => e.preventDefault()}
                                            className={isActive ? "text-orange-600" : "text-emerald-600"}
                                            disabled={tableLoading || actionLoading}
                                        >
                                            {isActive ? (
                                                <Ban className="mr-2 h-4 w-4 text-orange-600" />
                                            ) : (
                                                <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                                            )}
                                            {isActive ? "Ban User" : "Unban User"}
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>


                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>
                                                {isActive ? "Ban" : "Unban"} {user.name}?
                                            </AlertDialogTitle>
                                        </AlertDialogHeader>

                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={() =>
                                                    mSetStatus.mutate(
                                                        { userId: user.id, banned: isActive }
                                                    )
                                                }
                                            >
                                                Confirm
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>

                                <DropdownMenuSeparator />

                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600" disabled={tableLoading || actionLoading}>
                                            <TrashIcon className="mr-2 h-4 w-4 text-red-600" />
                                            Delete User
                                        </DropdownMenuItem>
                                    </AlertDialogTrigger>

                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>
                                                Delete {user.name}?
                                            </AlertDialogTitle>
                                        </AlertDialogHeader>

                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                className={buttonVariants({ variant: "destructive" })}
                                                onClick={() =>
                                                    mDeleteUser.mutate(user.id)
                                                }
                                            >
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>

                            </DropdownMenuContent>
                        </DropdownMenu>
                    </TooltipProvider>
                )
            }
        },
    ];

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-10 w-full" />

                <Skeleton className="h-40 w-full" />
            </div>
        );
    }


    const filterOptions = [
        {
            key: "mfa_enabled",
            title: "MFA",
            type: "facet",
            options: [
                { label: "Enabled", value: 1 },
                { label: "Disabled", value: 0 },
            ],
        },
        {
            key: "banned",
            title: "Status",
            type: "facet",
            options: [
                { label: "Active", value: 0 },
                { label: "Banned", value: 1 },
            ],
        }
    ]



    return (
        <div className="w-full">
            <div className="mb-4">
                <Button variant={tableLoading || actionLoading ? "secondary" : "default"} className="disabled:text-gray-600" asChild disabled={tableLoading || actionLoading}>
                    <Link href="/admin/manage-users/add">
                        {tableLoading || actionLoading ? <Spinner /> : <PlusIcon />} Add User
                    </Link>
                </Button>
            </div>

            <DataTableServer
                columns={columns}
                data={users}
                loading={tableLoading || actionLoading}
                pageCount={meta?.pagination?.total_pages}
                rowCount={meta?.pagination?.total}
                pagination={pagination}
                onPaginationChange={setPagination}
                searchColumnKey={{
                    type: "column",
                    columnKey: ["name", "email"],
                    label: ["name", "email"],
                }}
                // filter={filterOptions}
                onFiltersChange={(filters) => onFiltersChange(filters)}
            />
        </div>
    );
}
