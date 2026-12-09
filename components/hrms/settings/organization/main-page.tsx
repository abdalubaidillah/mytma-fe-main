"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchCompanies } from "@/lib/api-hrms";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, MapPin, Users, Briefcase, Search, LayoutGrid } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// Import real CRUD pages
import DepartmentsPage from "@/components/hrms/departments/main-page";
import BranchesPage from "@/components/hrms/branches/main-page";
import DesignationsPage from "@/components/hrms/designations/main-page";

export default function OrganizationSettingsPage() {
    const { data: companies, isLoading: companiesLoading } = useQuery({
        queryKey: ["companies-list"],
        queryFn: () => fetchCompanies(),
    });

    const safeCompanies = Array.isArray(companies) ? companies : ((companies as any)?.message || []);

    return (
        <div className="w-full pb-12">
            <div className="mb-6">
                <div className="flex items-center mb-1">
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                        Pengaturan Organisasi
                    </h1>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                    Kelola struktur organisasi, departemen, jabatan, dan cabang perusahaan Anda.
                </p>
            </div>
            <Tabs defaultValue="perusahaan" className="w-full">
                <div className="mb-6 w-full">
                    <TabsList variant="underline" className="w-full justify-start border-zinc-200 dark:border-zinc-800 gap-6 flex-wrap">
                        <TabsTrigger variant="underline" value="perusahaan" className="px-0">
                            Profil Perusahaan
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="cabang" className="px-0">
                            Cabang
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="departemen" className="px-0">
                            Departemen
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="jabatan" className="px-0">
                            Jabatan
                        </TabsTrigger>
                    </TabsList>
                </div>
                
                {/* PERUSAHAAN (Read-only MVP) */}
                <TabsContent value="perusahaan" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <div className="relative w-full sm:w-80">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                            <Input placeholder="Cari Perusahaan..." className="pl-9 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800" />
                        </div>
                    </div>
                    
                    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden shadow-sm">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200">
                                <tr>
                                    <th className="py-3.5 px-5 font-semibold">Nama Perusahaan</th>
                                    <th className="py-3.5 px-5 font-semibold">Singkatan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-zinc-700 dark:text-zinc-200">
                                {companiesLoading ? (
                                    <tr className="animate-pulse">
                                        <td className="py-4 px-5"><Skeleton className="h-4 w-40" /></td>
                                        <td className="py-4 px-5"><Skeleton className="h-4 w-20" /></td>
                                    </tr>
                                ) : safeCompanies.length === 0 ? (
                                    <tr>
                                        <td colSpan={2} className="py-8 text-center text-zinc-500 dark:text-zinc-400">
                                            Tidak ada data perusahaan (Read-only).
                                        </td>
                                    </tr>
                                ) : (
                                    safeCompanies.map((item: any) => (
                                        <tr key={item.name} className="hover:bg-zinc-50 dark:bg-zinc-900/50 transition-colors">
                                            <td className="py-4 px-5 font-medium text-zinc-900 dark:text-zinc-50">{item.company_name || item.name}</td>
                                            <td className="py-4 px-5">{item.abbr || "-"}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </TabsContent>

                {/* CABANG */}
                <TabsContent value="cabang" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <BranchesPage />
                </TabsContent>

                {/* DEPARTEMEN */}
                <TabsContent value="departemen" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <DepartmentsPage />
                </TabsContent>

                {/* JABATAN */}
                <TabsContent value="jabatan" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <DesignationsPage />
                </TabsContent>

            </Tabs>
        </div>
    );
}
