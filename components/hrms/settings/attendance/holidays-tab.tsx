"use client";

import { useState } from "react";
import { Search, Plus, CalendarIcon, DownloadCloud, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

export default function HolidaysTab() {
    const [isFetching, setIsFetching] = useState(false);
    const [holidays, setHolidays] = useState<any[]>([]);
    
    // Weekly holiday state
    const [weeklyHolidays, setWeeklyHolidays] = useState<string[]>(["Saturday", "Sunday"]);

    const fetchNagerDateHolidays = async () => {
        setIsFetching(true);
        try {
            const year = new Date().getFullYear();
            const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`);
            if (!res.ok) throw new Error("Gagal mengambil data dari API");
            const data = await res.json();
            setHolidays(data);
            toast.success(`Berhasil menarik ${data.length} hari libur nasional untuk tahun ${year}`);
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setIsFetching(false);
        }
    };

    const toggleWeeklyHoliday = (day: string) => {
        setWeeklyHolidays(prev => 
            prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
        );
    };

    const DAYS = [
        { id: "Monday", label: "Senin" },
        { id: "Tuesday", label: "Selasa" },
        { id: "Wednesday", label: "Rabu" },
        { id: "Thursday", label: "Kamis" },
        { id: "Friday", label: "Jumat" },
        { id: "Saturday", label: "Sabtu" },
        { id: "Sunday", label: "Minggu" },
    ];

    return (
        <div className="space-y-8 pt-4">
            {/* Weekly Holidays Section */}
            <div className="bg-card border border-border rounded-lg p-5 shadow-sm">
                <h3 className="text-lg font-semibold mb-2">Hari Libur Mingguan</h3>
                <p className="text-sm text-muted-foreground mb-4">Pilih hari-hari yang ditetapkan sebagai hari libur mingguan secara default.</p>
                <div className="flex flex-wrap gap-4">
                    {DAYS.map(day => (
                        <div key={day.id} className="flex items-center space-x-2">
                            <Checkbox 
                                id={`day-${day.id}`} 
                                checked={weeklyHolidays.includes(day.id)}
                                onCheckedChange={() => toggleWeeklyHoliday(day.id)}
                            />
                            <Label htmlFor={`day-${day.id}`} className="cursor-pointer font-normal">{day.label}</Label>
                        </div>
                    ))}
                </div>
                <div className="mt-4">
                    <Button variant="outline" size="sm" onClick={() => toast.success("Pengaturan hari libur mingguan disimpan")}>
                        Simpan Pengaturan Mingguan
                    </Button>
                </div>
            </div>

            {/* National/Public Holidays Section */}
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                        <Input placeholder="Cari kalender libur..." className="pl-9 bg-card border-border" />
                    </div>
                    <div className="flex gap-2">
                        <Button 
                            variant="outline" 
                            className="gap-2 shadow-sm"
                            onClick={fetchNagerDateHolidays}
                            disabled={isFetching}
                        >
                            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <DownloadCloud className="h-4 w-4" />}
                            Tarik Data Libur (API)
                        </Button>
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-sm">
                                    <Plus className="h-4 w-4" /> Buat Kalender
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                                <DialogHeader>
                                    <DialogTitle>Buat Kalender Libur</DialogTitle>
                                    <DialogDescription>
                                        Tetapkan kalender libur tahunan untuk operasional.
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
                                    <Button type="button" className="bg-[#CD4849] hover:bg-[#B13540] text-white">Simpan</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
                
                <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-muted border-b border-border text-muted-foreground">
                            <tr>
                                <th className="py-3.5 px-5 font-semibold">Tanggal</th>
                                <th className="py-3.5 px-5 font-semibold">Nama Hari Libur</th>
                                <th className="py-3.5 px-5 font-semibold">Jenis</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-muted-foreground">
                            {holidays.length > 0 ? holidays.map((h, i) => (
                                <tr key={i} className="hover:bg-muted/70 transition-colors">
                                    <td className="py-4 px-5 font-medium text-foreground">{h.date}</td>
                                    <td className="py-4 px-5">{h.localName}</td>
                                    <td className="py-4 px-5">Nasional</td>
                                </tr>
                            )) : (
                                <tr className="hover:bg-muted/70 transition-colors">
                                    <td className="py-4 px-5 font-medium text-foreground text-center" colSpan={3}>
                                        Belum ada data hari libur ditarik. Silakan gunakan tombol di atas.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
