"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchLeaveSettings, updateLeaveSettings } from "@/lib/api-hrms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function GlobalSettingsTab() {
    const queryClient = useQueryClient();

    const { data: settingsData, isLoading } = useQuery({
        queryKey: ["leave-settings"],
        queryFn: () => fetchLeaveSettings(),
    });

    const [form, setForm] = useState({
        annual_leave_activation_months: 12,
        annual_leave_default_days: 12,
        pro_rata_first_year: true,
        sick_leave_requires_attachment: true,
        sick_leave_max_days_without_attachment: 1
    });

    useEffect(() => {
        if (settingsData) {
            setForm({
                annual_leave_activation_months: settingsData.annual_leave_activation_months ?? 12,
                annual_leave_default_days: settingsData.annual_leave_default_days ?? 12,
                pro_rata_first_year: settingsData.pro_rata_first_year ?? true,
                sick_leave_requires_attachment: settingsData.sick_leave_requires_attachment ?? true,
                sick_leave_max_days_without_attachment: settingsData.sick_leave_max_days_without_attachment ?? 1
            });
        }
    }, [settingsData]);

    const mutation = useMutation({
        mutationFn: async () => {
            return await updateLeaveSettings(form);
        },
        onSuccess: () => {
            toast.success("Pengaturan global berhasil disimpan!");
            queryClient.invalidateQueries({ queryKey: ["leave-settings"] });
        },
        onError: (error: Error) => {
            toast.error(`Gagal menyimpan: ${error.message}`);
        },
    });

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-[200px] w-full" />
                <Skeleton className="h-[200px] w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Pengaturan Global</h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Konfigurasi fallback dan aturan umum (legacy) untuk modul cuti.</p>
                </div>
                <Button 
                    onClick={() => mutation.mutate()} 
                    disabled={mutation.isPending}
                    className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-md"
                >
                    {mutation.isPending ? "Menyimpan..." : <><Save className="h-4 w-4" /> Simpan Perubahan</>}
                </Button>
            </div>

            <div className="grid gap-6">
                <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm rounded-xl overflow-hidden">
                    <CardHeader className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-100 dark:border-zinc-800/50 pb-4">
                        <CardTitle className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Kebijakan Umum Cuti Tahunan</CardTitle>
                        <CardDescription>Aturan default sistem jika policy khusus belum ditetapkan.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Bulan Aktivasi Hak Cuti <span className="text-red-500">*</span></Label>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">Karyawan baru akan mendapatkan hak cuti tahunan setelah bekerja selama (bulan):</p>
                                <Input 
                                    type="number" 
                                    min={0}
                                    value={form.annual_leave_activation_months}
                                    onChange={(e) => setForm({ ...form, annual_leave_activation_months: parseInt(e.target.value) || 0 })}
                                    className="max-w-[200px] focus-visible:ring-indigo-500"
                                />
                            </div>
                            <div className="space-y-3">
                                <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Jatah Cuti Tahunan Standar <span className="text-red-500">*</span></Label>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">Jumlah maksimal hari cuti tahunan yang didapat per tahun (umumnya 12):</p>
                                <Input 
                                    type="number" 
                                    min={0}
                                    value={form.annual_leave_default_days}
                                    onChange={(e) => setForm({ ...form, annual_leave_default_days: parseInt(e.target.value) || 0 })}
                                    className="max-w-[200px] focus-visible:ring-indigo-500"
                                />
                            </div>
                        </div>
                        <Separator className="bg-slate-100 dark:bg-zinc-800" />
                        <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                                <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Sistem Pro-rata Tahun Pertama</Label>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-xl">
                                    Jika diaktifkan, jatah cuti karyawan di tahun pertama mereka aktif akan dihitung secara proporsional (pro-rata) berdasarkan sisa bulan di tahun tersebut, bukan langsung diberikan penuh.
                                </p>
                            </div>
                            <Switch 
                                checked={form.pro_rata_first_year}
                                onCheckedChange={(c) => setForm({ ...form, pro_rata_first_year: c })}
                                className="data-[state=checked]:bg-[#CD4849]"
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm rounded-xl overflow-hidden">
                    <CardHeader className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-100 dark:border-zinc-800/50 pb-4">
                        <CardTitle className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Kebijakan Umum Cuti Sakit</CardTitle>
                        <CardDescription>Atur kewajiban dan batasan lampiran surat keterangan dokter secara global.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6">
                        <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                                <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Wajib Lampirkan Surat Dokter</Label>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xl">
                                    Paksa karyawan untuk selalu melampirkan *file* Surat Keterangan Dokter saat mengajukan Cuti Sakit. Jika dimatikan, lampiran bersifat opsional.
                                </p>
                            </div>
                            <Switch 
                                checked={form.sick_leave_requires_attachment}
                                onCheckedChange={(c) => setForm({ ...form, sick_leave_requires_attachment: c })}
                                className="data-[state=checked]:bg-[#CD4849]"
                            />
                        </div>
                        
                        {form.sick_leave_requires_attachment && (
                            <>
                                <Separator className="bg-slate-100" />
                                <div className="space-y-3">
                                    <Label className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">Batas Hari Sakit Tanpa Surat</Label>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">Maksimal hari cuti sakit yang diperbolehkan tanpa melampirkan surat dokter (Jika aturan di atas bisa dilonggarkan untuk sakit ringan 1 hari):</p>
                                    <Input 
                                        type="number" 
                                        min={0}
                                        value={form.sick_leave_max_days_without_attachment}
                                        onChange={(e) => setForm({ ...form, sick_leave_max_days_without_attachment: parseInt(e.target.value) || 0 })}
                                        className="max-w-[200px] focus-visible:ring-indigo-500"
                                    />
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
