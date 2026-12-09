"use client";

import { CalendarOff, AlignJustify, FileWarning, Settings2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeaveTypesTab } from "./leave-types-tab";
import { LeavePoliciesTab } from "./leave-policies-tab";
import { GlobalSettingsTab } from "./global-settings-tab";
import { LeavePolicyAssignmentsTab } from "./leave-policy-assignments-tab";

export default function MainLeaveSettingsPage() {
    return (
        <div className="w-full pb-12">
            
            {/* Header Settings Minimalis */}
            <div className="mb-6">
                <div className="flex items-center mb-1">
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                        Pengaturan Cuti
                    </h1>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                    Konfigurasi Tipe Cuti, Kebijakan (Policy), dan Aturan Global Perusahaan.
                </p>
            </div>

            {/* Layout Tab Horizontal (Underline Style) */}
            <Tabs defaultValue="types" className="w-full">
                
                {/* Navigasi Horizontal */}
                <div className="mb-6 w-full">
                    <TabsList variant="underline" className="w-full justify-start border-zinc-200 dark:border-zinc-800 gap-6 flex-wrap">
                        <TabsTrigger variant="underline" value="types" className="px-0">
                            Tipe Cuti
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="policies" className="px-0">
                            Kebijakan Cuti
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="assignments" className="px-0">
                            Penerapan Kebijakan
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="global" className="px-0">
                            Pengaturan Global
                        </TabsTrigger>
                    </TabsList>
                </div>
                
                <TabsContent value="types" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <LeaveTypesTab />
                </TabsContent>
                
                <TabsContent value="policies" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <LeavePoliciesTab />
                </TabsContent>
                
                <TabsContent value="assignments" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <LeavePolicyAssignmentsTab />
                </TabsContent>
                
                <TabsContent value="global" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <GlobalSettingsTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}
