"use client";

import { useState, useEffect } from "react";
import { fetchAttendancePolicies, createAttendancePolicy, updateAttendancePolicy, fetchHolidayLists } from "@/lib/api-hrms";

import { Search, Plus, Clock, CalendarDays, FileText, Settings2, Trash2 } from "lucide-react";
import LocationsTab from "./locations-tab";
import ShiftsTab from "./shifts-tab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export default function AttendanceSettingsPage() {
    const [policies, setPolicies] = useState<any[]>([]);
    const [holidays, setHolidays] = useState<any[]>([]);
    const [isPolicyLoading, setIsPolicyLoading] = useState(true);
    const [isHolidayLoading, setIsHolidayLoading] = useState(true);
    const [isPolicyDialogOpen, setIsPolicyDialogOpen] = useState(false);
    
    const [policySearch, setPolicySearch] = useState("");
    
    // Policy form state
    const [isEditMode, setIsEditMode] = useState(false);
    const [policyName, setPolicyName] = useState("");
    const [gracePeriod, setGracePeriod] = useState("15");
    const [holidayList, setHolidayList] = useState("none");
    const [autoAttendance, setAutoAttendance] = useState("Enabled");
    const [startTime, setStartTime] = useState("08:00");
    const [endTime, setEndTime] = useState("17:00");

    const loadPolicies = async () => {
        setIsPolicyLoading(true);
        try {
            const data = await fetchAttendancePolicies({ include_disabled: 1 });
            setPolicies(data);
        } catch (e) {
            console.error(e);
            toast.error("Gagal memuat kebijakan kehadiran");
        } finally {
            setIsPolicyLoading(false);
        }
    };

    const loadHolidays = async () => {
        setIsHolidayLoading(true);
        try {
            const data = await fetchHolidayLists();
            setHolidays(data);
        } catch (e) {
            console.error(e);
            toast.error("Gagal memuat kalender libur");
        } finally {
            setIsHolidayLoading(false);
        }
    };

    useEffect(() => {
        loadPolicies();
        loadHolidays();
    }, []);

    const handleSavePolicy = async () => {
        if (!policyName.trim()) {
            toast.error("Nama kebijakan wajib diisi");
            return;
        }
        if (!startTime || !endTime) {
            toast.error("Jam masuk dan jam keluar wajib diisi");
            return;
        }

        try {
            const formatTime = (t: string) => {
                const parts = t.split(":");
                return `${parts[0].padStart(2, '0')}:${parts[1] || '00'}:00`;
            };

            const payload: any = {
                start_time: formatTime(startTime),
                end_time: formatTime(endTime),
                late_entry_grace_period: parseInt(gracePeriod) || 0,
                enable_auto_attendance: autoAttendance === "Enabled" ? 1 : 0,
                holiday_list: holidayList && holidayList !== "none" ? holidayList : null,
            };

            if (isEditMode) {
                await updateAttendancePolicy(policyName, payload);
                toast.success("Kebijakan kehadiran berhasil diperbarui");
            } else {
                await createAttendancePolicy({ name: policyName.trim(), ...payload });
                toast.success("Kebijakan kehadiran berhasil dibuat");
            }
            setIsPolicyDialogOpen(false);
            handleCreateNew();
            loadPolicies();
        } catch (e: any) {
            console.error(e);
            toast.error(e.message || "Gagal menyimpan kebijakan kehadiran");
        }
    };

    const handleEditPolicy = (p: any) => {
        setIsEditMode(true);
        setPolicyName(p.name);
        setStartTime(p.start_time ? p.start_time.split(":").slice(0, 2).join(":") : "08:00");
        setEndTime(p.end_time ? p.end_time.split(":").slice(0, 2).join(":") : "17:00");
        setGracePeriod(p.late_entry_grace_period !== undefined && p.late_entry_grace_period !== null ? p.late_entry_grace_period.toString() : "15");
        setHolidayList(p.holiday_list || "none");
        setAutoAttendance(p.enable_auto_attendance === 1 ? "Enabled" : "Disabled");
        setIsPolicyDialogOpen(true);
    };

    const handleCreateNew = () => {
        setIsEditMode(false);
        setPolicyName("");
        setGracePeriod("15");
        setHolidayList("none");
        setAutoAttendance("Enabled");
        setStartTime("08:00");
        setEndTime("17:00");
    };

    return (
        <div className="w-full pb-12">
            
            {/* Header Settings Minimalis */}
            <div className="mb-6">
                <div className="flex items-center mb-1">
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                        Pengaturan Kehadiran
                    </h1>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">
                    Kelola parameter absensi, titik lokasi presensi, jadwal shift, dan kalender libur operasional.
                </p>
            </div>

            {/* Layout Tab Horizontal (Underline Style) */}
            <Tabs defaultValue="policies" className="w-full">
                
                {/* Navigasi Horizontal */}
                <div className="mb-6 w-full">
                    <TabsList variant="underline" className="w-full justify-start border-zinc-200 dark:border-zinc-800 gap-6 flex-wrap">
                        <TabsTrigger variant="underline" value="policies" className="px-0">
                            Kebijakan Kehadiran
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="locations" className="px-0">
                            Lokasi Kerja
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="shifts" className="px-0">
                            Jenis Shift
                        </TabsTrigger>
                        <TabsTrigger variant="underline" value="holidays" className="px-0">
                            Hari Libur
                        </TabsTrigger>
                    </TabsList>
                </div>

                {/* Konten Area - Tanpa Card Outline yang berlebihan */}
                
                {/* TAB 1: KEBIJAKAN KEHADIRAN */}
                <TabsContent value="policies" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    {(() => {
                        const filteredPolicies = policies.filter((p) =>
                            (p.name || "").toLowerCase().includes(policySearch.toLowerCase())
                        );

                        return (
                            <>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                                    <div className="relative w-full sm:w-80">
                                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                                        <Input
                                            placeholder="Cari kebijakan kehadiran..."
                                            value={policySearch}
                                            onChange={(e) => setPolicySearch(e.target.value)}
                                            className="pl-9 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800"
                                        />
                                    </div>
                                    <Dialog open={isPolicyDialogOpen} onOpenChange={setIsPolicyDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-sm" onClick={handleCreateNew}>
                                                <Plus className="h-4 w-4" /> Buat Kebijakan
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[425px]">
                                            <DialogHeader>
                                                <DialogTitle>{isEditMode ? "Edit Kebijakan Kehadiran" : "Buat Kebijakan Kehadiran"}</DialogTitle>
                                                <DialogDescription>
                                                    {isEditMode ? "Ubah pengaturan kebijakan kehadiran ini." : "Tambahkan kebijakan kehadiran baru untuk organisasi Anda."}
                                                </DialogDescription>
                                            </DialogHeader>
                                            <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto px-1">
                                                <div className="space-y-2">
                                                    <Label htmlFor="policy-name">Nama Kebijakan</Label>
                                                    <Input id="policy-name" placeholder="Cth: Standard Policy" value={policyName} onChange={e => setPolicyName(e.target.value)} disabled={isEditMode} />
                                                </div>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label htmlFor="policy-start-time">Jam Masuk</Label>
                                                        <Input id="policy-start-time" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label htmlFor="policy-end-time">Jam Keluar</Label>
                                                        <Input id="policy-end-time" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="grace-period">Grace Period (Menit)</Label>
                                                    <Input id="grace-period" type="number" placeholder="15" value={gracePeriod} onChange={e => setGracePeriod(e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="holiday-list">Kalender Libur</Label>
                                                    <Select value={holidayList} onValueChange={setHolidayList}>
                                                        <SelectTrigger id="holiday-list">
                                                            <SelectValue placeholder="Pilih Kalender Libur" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="none">Tanpa Kalender Libur</SelectItem>
                                                            {holidays.map((h: any) => (
                                                                <SelectItem key={h.name} value={h.name}>
                                                                    {h.holiday_list_name || h.name}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Auto Attendance</Label>
                                                    <Select value={autoAttendance} onValueChange={setAutoAttendance}>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Pilih Auto Attendance" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="Enabled">Enabled</SelectItem>
                                                            <SelectItem value="Disabled">Disabled</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>
                                            <DialogFooter>
                                                <Button type="button" className="bg-[#CD4849] hover:bg-[#B13540] text-white" onClick={handleSavePolicy}>Simpan Kebijakan</Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                                
                                <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden shadow-sm">
                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                        <thead className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200">
                                            <tr>
                                                <th className="py-3.5 px-5 font-semibold">Nama Kebijakan</th>
                                                <th className="py-3.5 px-5 font-semibold">Jam Kerja</th>
                                                <th className="py-3.5 px-5 font-semibold">Grace Period</th>
                                                <th className="py-3.5 px-5 font-semibold">Kalender Libur</th>
                                                <th className="py-3.5 px-5 font-semibold">Auto Attendance</th>
                                                <th className="py-3.5 px-5 font-semibold">Status</th>
                                                <th className="py-3.5 px-5 font-semibold text-right">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-zinc-700 dark:text-zinc-200">
                                            {isPolicyLoading ? (
                                                <tr>
                                                    <td colSpan={7} className="py-8 text-center text-zinc-500 dark:text-zinc-400">Memuat data...</td>
                                                </tr>
                                            ) : filteredPolicies.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} className="py-8 text-center text-zinc-500 dark:text-zinc-400">
                                                        {policySearch ? `Tidak ada kebijakan kehadiran yang cocok dengan "${policySearch}"` : "Belum ada kebijakan kehadiran"}
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredPolicies.map((p, i) => (
                                                    <tr key={p.name || i} className="hover:bg-zinc-50 dark:bg-zinc-900/50 transition-colors">
                                                        <td className="py-4 px-5 font-medium text-zinc-900 dark:text-zinc-50">{p.name}</td>
                                                        <td className="py-4 px-5 font-mono text-xs">
                                                            {p.start_time ? p.start_time.slice(0, 5) : "--:--"} - {p.end_time ? p.end_time.slice(0, 5) : "--:--"}
                                                        </td>
                                                        <td className="py-4 px-5">{p.late_entry_grace_period ?? 0} Menit</td>
                                                        <td className="py-4 px-5 text-zinc-600 dark:text-zinc-300">{p.holiday_list || "-"}</td>
                                                        <td className="py-4 px-5">
                                                            <Badge variant="outline" className={p.enable_auto_attendance === 0 ? "text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50" : "text-emerald-600 border-emerald-200 bg-emerald-50"}>
                                                                {p.enable_auto_attendance === 0 ? "Disabled" : "Enabled"}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-4 px-5">
                                                            {p.disabled ? (
                                                                <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-none shadow-none">Nonaktif</Badge>
                                                            ) : (
                                                                <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none shadow-none">Aktif</Badge>
                                                            )}
                                                        </td>
                                                        <td className="py-4 px-5 text-right">
                                                            <Button variant="ghost" size="sm" onClick={() => handleEditPolicy(p)} className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:text-zinc-50">Edit</Button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        );
                    })()}
                </TabsContent>

                {/* TAB 2: LOKASI KERJA */}
                <TabsContent value="locations" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <LocationsTab />
                </TabsContent>

                {/* TAB 3: JENIS SHIFT */}
                <TabsContent value="shifts" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <ShiftsTab />
                </TabsContent>

                {/* TAB 4: HARI LIBUR */}
                <TabsContent value="holidays" className="m-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <div className="relative w-full sm:w-80">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                            <Input placeholder="Cari kalender libur..." className="pl-9 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800" />
                        </div>
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-sm">
                                    <Plus className="h-4 w-4" /> Buat Kalender Libur
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                                <DialogHeader>
                                    <DialogTitle>Buat Kalender Libur</DialogTitle>
                                    <DialogDescription>
                                        Tetapkan kalender libur tahunan untuk operasional perusahaan.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="calendar-name">Nama Kalender</Label>
                                        <Input id="calendar-name" placeholder="Cth: Libur Nasional 2026" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="active-year">Tahun Aktif</Label>
                                        <Input id="active-year" type="number" placeholder="2026" defaultValue={2026} />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button type="button" className="bg-[#CD4849] hover:bg-[#B13540] text-white">Simpan Kalender</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                    
                    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden shadow-sm">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200">
                                <tr>
                                    <th className="py-3.5 px-5 font-semibold">Nama Kalender</th>
                                    <th className="py-3.5 px-5 font-semibold">Total Hari Libur</th>
                                    <th className="py-3.5 px-5 font-semibold">Tahun Aktif</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-zinc-700 dark:text-zinc-200">
                                {isHolidayLoading ? (
                                    <tr>
                                        <td colSpan={3} className="py-8 text-center text-zinc-500 dark:text-zinc-400">Memuat data kalender libur...</td>
                                    </tr>
                                ) : holidays.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="py-8 text-center text-zinc-500 dark:text-zinc-400">Belum ada kalender libur</td>
                                    </tr>
                                ) : (
                                    holidays.map((h, i) => (
                                        <tr key={i} className="hover:bg-zinc-50 dark:bg-zinc-900/50 transition-colors">
                                            <td className="py-4 px-5 font-medium text-zinc-900 dark:text-zinc-50">{h.holiday_list_name || h.name}</td>
                                            <td className="py-4 px-5">{h.total_holidays || "-"} Hari</td>
                                            <td className="py-4 px-5 font-medium">{h.from_date ? new Date(h.from_date).getFullYear() : "-"}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </TabsContent>

            </Tabs>
        </div>
    );
}