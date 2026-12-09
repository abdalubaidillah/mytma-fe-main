"use client";

import { useQuery } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { MapPin, Search, PlusCircle, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { DataTableServer } from "@/components/ui/data-table-server";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ChangePlacementModal } from "./change-placement-modal";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";

import useProfile from "@/hooks/zustand/use-profile";
import { fetchEmployees, fetchDepartments, fetchBranches, type Employee } from "@/lib/api-hrms";

export default function MainPageConfiguration() {
    const { isLoading: profileLoading, hasHydrated } = useProfile();
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    
    // Filters state
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
    const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
    const [deptSearch, setDeptSearch] = useState("");
    const [branchSearch, setBranchSearch] = useState("");

    const {
        data: allEmployees,
        isLoading,
        isFetching,
        isError,
    } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
        placeholderData: (prev) => prev,
    });

    const { data: deptData } = useQuery({
        queryKey: ["departments"],
        queryFn: () => fetchDepartments(),
    });

    const { data: branchData } = useQuery({
        queryKey: ["branches"],
        queryFn: () => fetchBranches(),
    });

    const departmentOptions = useMemo(() => {
        const set = new Set<string>();
        if (Array.isArray(deptData)) {
            deptData.forEach((d: any) => {
                const name = (d.name || d.department_name || "").trim();
                if (name) set.add(name);
            });
        }
        if (Array.isArray(allEmployees)) {
            allEmployees.forEach((e: any) => {
                const d = (e.department || "").trim();
                if (d) set.add(d);
            });
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [deptData, allEmployees]);

    const branchOptions = useMemo(() => {
        const set = new Set<string>();
        if (Array.isArray(branchData)) {
            branchData.forEach((b: any) => {
                const name = (b.name || b.branch || "").trim();
                if (name) set.add(name);
            });
        }
        if (Array.isArray(allEmployees)) {
            allEmployees.forEach((e: any) => {
                const b = (e.branch || "").trim();
                if (b) set.add(b);
            });
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [branchData, allEmployees]);

    const filteredDeptOptions = useMemo(() => {
        if (!deptSearch.trim()) return departmentOptions;
        const q = deptSearch.toLowerCase().trim();
        return departmentOptions.filter((d) => d.toLowerCase().includes(q));
    }, [departmentOptions, deptSearch]);

    const filteredBranchOptions = useMemo(() => {
        if (!branchSearch.trim()) return branchOptions;
        const q = branchSearch.toLowerCase().trim();
        return branchOptions.filter((b) => b.toLowerCase().includes(q));
    }, [branchOptions, branchSearch]);

    const employees = useMemo(() => {
        if (!allEmployees) return [];
        let filtered = [...allEmployees];

        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            filtered = filtered.filter((e) =>
                e.employee_name?.toLowerCase().includes(lower) || e.name?.toLowerCase().includes(lower)
            );
        }

        if (selectedDepts.length > 0) {
            filtered = filtered.filter((e) => {
                if (!e.department) return false;
                const empDept = e.department.toLowerCase().trim();
                return selectedDepts.some((selected) => {
                    const s = selected.toLowerCase().trim();
                    return empDept === s || empDept.includes(s) || s.includes(empDept);
                });
            });
        }

        if (selectedBranches.length > 0) {
            filtered = filtered.filter((e) => {
                if (!e.branch) return false;
                const empBranch = e.branch.toLowerCase().trim();
                return selectedBranches.some((selected) => {
                    const s = selected.toLowerCase().trim();
                    return empBranch === s || empBranch.includes(s) || s.includes(empBranch);
                });
            });
        }

        return filtered;
    }, [allEmployees, searchTerm, selectedDepts, selectedBranches]);

    const totalCount = employees.length;
    const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const paginatedEmployees = useMemo(() => {
        const start = pagination.pageIndex * pagination.pageSize;
        return employees.slice(start, start + pagination.pageSize);
    }, [employees, pagination]);

    const tableLoading = profileLoading || !hasHydrated || isLoading || isFetching;

    useEffect(() => {
        if (tableLoading) {
            toast.loading("Memuat data karyawan...", { id: "placement-loading" });
        } else if (isError) {
            toast.error("Gagal memuat data karyawan", { id: "placement-loading" });
        } else {
            toast.dismiss("placement-loading");
        }
    }, [tableLoading, isError]);

    const columns = useMemo<ColumnDef<Employee>[]>(() => [
        {
            accessorKey: "employee_name",
            header: "Nama Karyawan",
            cell: ({ row }) => {
                const emp = row.original;
                const initials = emp.employee_name
                    ?.split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || "?";
                return (
                    <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 bg-zinc-100 text-zinc-600 dark:text-zinc-300 font-semibold dark:bg-zinc-800 dark:text-zinc-300">
                            <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                            <span className="font-semibold text-sm leading-tight text-zinc-800 dark:text-zinc-200">
                                {emp.employee_name}
                            </span>
                            <span className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                                {emp.name}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: "department",
            header: "Departemen",
            cell: ({ row }) => {
                const dept = row.original.department;
                return <span className="text-sm text-zinc-600 dark:text-zinc-400">{dept || "-"}</span>;
            },
        },
        {
            accessorKey: "branch",
            header: "Cabang",
            cell: ({ row }) => {
                const branch = row.original.branch || "-";
                return (
                    <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="text-sm">{branch}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: "designation",
            header: "Jabatan (Tipe)",
            cell: ({ row }) => {
                const desig = row.original.designation;
                return <span className="text-sm text-zinc-600 dark:text-zinc-400">{desig || "-"}</span>;
            },
        },
        {
            id: "actions",
            header: "Aksi",
            cell: ({ row }) => {
                return (
                    <ChangePlacementModal employee={row.original} />
                );
            },
        },
    ], []);

    const toggleDept = (dept: string) => {
        setSelectedDepts((prev) =>
            prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
        );
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    };

    const toggleBranch = (branch: string) => {
        setSelectedBranches((prev) =>
            prev.includes(branch) ? prev.filter((b) => b !== branch) : [...prev, branch]
        );
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    };

    return (
        <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
                <h1 className="text-2xl font-bold tracking-tight uppercase">PENEMPATAN KARYAWAN</h1>
                <p className="text-muted-foreground text-sm mt-1">
                    Kelola perpindahan dan penempatan lokasi serta departemen karyawan
                </p>
            </div>

            <div>
                <DataTableServer
                    columns={columns as any}
                    data={paginatedEmployees}
                    loading={tableLoading}
                    pagination={pagination}
                    onPaginationChange={setPagination}
                    pageCount={pageCount}
                    rowCount={totalCount}
                    searchColumnKey={{
                        type: "column",
                        columnKey: ["employee_name"],
                        label: ["nama karyawan"],
                    }}
                    onFiltersChange={(filters) => {
                        const val = (filters.filters?.employee_name as string) ?? filters.search ?? "";
                        setSearchTerm(val);
                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                    }}
                    toolbarContent={
                        <>
                            {/* Filter Departemen */}
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm" className="h-8 border-dashed gap-2">
                                        <PlusCircle className="h-4 w-4" />
                                        Departemen
                                        {selectedDepts.length > 0 && (
                                            <span className="ml-1 rounded-sm bg-secondary px-1 font-normal">
                                                {selectedDepts.length}
                                            </span>
                                        )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[210px] p-2" align="start">
                                    <div className="space-y-2">
                                        <div className="flex items-center px-2 pb-1.5 border-b">
                                            <Search className="h-3.5 w-3.5 mr-2 text-muted-foreground shrink-0" />
                                            <input 
                                                placeholder="Cari Departemen..." 
                                                value={deptSearch}
                                                onChange={(e) => setDeptSearch(e.target.value)}
                                                className="w-full text-xs outline-none bg-transparent placeholder:text-muted-foreground" 
                                            />
                                        </div>
                                        <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
                                            {filteredDeptOptions.length > 0 ? (
                                                filteredDeptOptions.map((dept) => (
                                                    <div 
                                                        key={dept} 
                                                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted/50 rounded-md cursor-pointer" 
                                                        onClick={() => toggleDept(dept)}
                                                    >
                                                        <Checkbox checked={selectedDepts.includes(dept)} className="h-4 w-4" />
                                                        <span className="text-xs font-medium leading-none truncate">{dept}</span>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-3 text-xs text-center text-muted-foreground">
                                                    Departemen tidak ditemukan
                                                </div>
                                            )}
                                        </div>
                                        {selectedDepts.length > 0 && (
                                            <div className="pt-1 border-t">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="w-full h-7 text-xs text-muted-foreground hover:text-foreground justify-center"
                                                    onClick={() => {
                                                        setSelectedDepts([]);
                                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                                    }}
                                                >
                                                    Hapus Filter ({selectedDepts.length})
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </PopoverContent>
                            </Popover>

                            {/* Filter Cabang */}
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" size="sm" className="h-8 border-dashed gap-2">
                                        <PlusCircle className="h-4 w-4" />
                                        Cabang
                                        {selectedBranches.length > 0 && (
                                            <span className="ml-1 rounded-sm bg-secondary px-1 font-normal">
                                                {selectedBranches.length}
                                            </span>
                                        )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[210px] p-2" align="start">
                                    <div className="space-y-2">
                                        <div className="flex items-center px-2 pb-1.5 border-b">
                                            <Search className="h-3.5 w-3.5 mr-2 text-muted-foreground shrink-0" />
                                            <input 
                                                placeholder="Cari Cabang..." 
                                                value={branchSearch}
                                                onChange={(e) => setBranchSearch(e.target.value)}
                                                className="w-full text-xs outline-none bg-transparent placeholder:text-muted-foreground" 
                                            />
                                        </div>
                                        <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
                                            {filteredBranchOptions.length > 0 ? (
                                                filteredBranchOptions.map((branch) => (
                                                    <div 
                                                        key={branch} 
                                                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted/50 rounded-md cursor-pointer" 
                                                        onClick={() => toggleBranch(branch)}
                                                    >
                                                        <Checkbox checked={selectedBranches.includes(branch)} className="h-4 w-4" />
                                                        <span className="text-xs font-medium leading-none truncate">{branch}</span>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-3 text-xs text-center text-muted-foreground">
                                                    Cabang tidak ditemukan
                                                </div>
                                            )}
                                        </div>
                                        {selectedBranches.length > 0 && (
                                            <div className="pt-1 border-t">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="w-full h-7 text-xs text-muted-foreground hover:text-foreground justify-center"
                                                    onClick={() => {
                                                        setSelectedBranches([]);
                                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                                    }}
                                                >
                                                    Hapus Filter ({selectedBranches.length})
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </PopoverContent>
                            </Popover>

                            {/* Tombol Reset Jika Ada Filter Aktif */}
                            {(selectedDepts.length > 0 || selectedBranches.length > 0) && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setSelectedDepts([]);
                                        setSelectedBranches([]);
                                        setDeptSearch("");
                                        setBranchSearch("");
                                        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                                    }}
                                    className="h-8 px-2 lg:px-3 text-xs gap-1 text-muted-foreground hover:text-foreground"
                                >
                                    Reset
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    }
                />
            </div>
        </div>
    );
}
