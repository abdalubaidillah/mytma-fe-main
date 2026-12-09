"use client";

import { useQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { fetchCompanies } from "@/lib/api-hrms";

export function CompanyTab() {
    const { data: companies, isLoading } = useQuery({
        queryKey: ["companies"],
        queryFn: () => fetchCompanies(),
    });

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-semibold text-card-foreground">Profil Perusahaan</h2>
                    <p className="text-sm text-muted-foreground">Data perusahaan yang terdaftar di sistem.</p>
                </div>
                <Badge variant="outline" className="text-muted-foreground bg-muted gap-1.5 px-3 py-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {isLoading ? "..." : companies?.length || 0} perusahaan
                </Badge>
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
                <Table>
                    <TableHeader className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Nama Perusahaan</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">ID</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Singkatan</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 2 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                </TableRow>
                            ))
                        ) : companies?.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center py-12 text-muted-foreground">
                                    <Building2 className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">Belum ada perusahaan terdaftar.</p>
                                    <p className="text-xs mt-1">Data perusahaan dikelola melalui Frappe/ERPNext.</p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            companies?.map((company) => (
                                <TableRow key={company.name} className="hover:bg-muted/50 transition-colors">
                                    <TableCell className="font-medium text-foreground">{company.company_name}</TableCell>
                                    <TableCell className="text-muted-foreground font-mono text-xs">{company.name}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="bg-muted text-muted-foreground font-mono">
                                            {company.abbr}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
