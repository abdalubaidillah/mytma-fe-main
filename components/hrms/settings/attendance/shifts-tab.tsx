"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Ban, Search, Clock, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    fetchShiftTypes,
    createShiftType,
    updateShiftType,
    deleteShiftType,
    activateShiftType,
    type ShiftType,
} from "@/lib/api-hrms";

const EMPTY_FORM = {
    shift_name: "",
    start_time: "08:00",
    end_time: "17:00",
    has_break: false,
    break_start_time: "12:00",
    break_end_time: "13:00",
    late_entry_grace_period: "15",
};

function calculateMinutes(start: string, end: string): number | null {
    if (!start || !end) return null;
    const [h1, m1] = start.split(":").map(Number);
    const [h2, m2] = end.split(":").map(Number);
    if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) return null;
    let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (diff < 0) diff += 24 * 60;
    return diff;
}

function formatTimeToSeconds(time: string): string {
    if (!time) return "00:00:00";
    const parts = time.split(":");
    const h = (parts[0] || "00").padStart(2, "0");
    const m = (parts[1] || "00").padStart(2, "0");
    const s = (parts[2] || "00").padStart(2, "0");
    return `${h}:${m}:${s}`;
}

function formatDisplayTime(time?: string): string {
    if (!time) return "--:--";
    const parts = time.split(":");
    return `${parts[0].padStart(2, "0")}:${(parts[1] || "00").padStart(2, "0")}`;
}

export default function ShiftsTab() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<ShiftType | null>(null);
    const [disableTarget, setDisableTarget] = useState<ShiftType | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);

    const { data: shifts, isLoading } = useQuery({
        queryKey: ["shift-types", { include_disabled: 1 }],
        queryFn: () => fetchShiftTypes(true),
    });

    const invalidateAllShiftQueries = () => {
        queryClient.invalidateQueries({ queryKey: ["shift-types"] });
        queryClient.invalidateQueries({ queryKey: ["shifts"] });
        queryClient.invalidateQueries({ queryKey: ["shifts-list"] });
    };

    const saveMutation = useMutation({
        mutationFn: async (payload: typeof form) => {
            const shiftName = payload.shift_name.trim();
            if (!shiftName) {
                throw new Error("Nama shift wajib diisi");
            }
            if (!payload.start_time || !payload.end_time) {
                throw new Error("Jam masuk dan jam keluar wajib diisi");
            }
            if (payload.has_break && (!payload.break_start_time || !payload.break_end_time)) {
                throw new Error("Jam mulai dan jam selesai istirahat wajib diisi jika istirahat diaktifkan");
            }

            const body: any = {
                name: editingItem ? editingItem.name : shiftName,
                start_time: formatTimeToSeconds(payload.start_time),
                end_time: formatTimeToSeconds(payload.end_time),
                late_entry_grace_period: parseInt(payload.late_entry_grace_period) || 0,
            };

            if (payload.has_break) {
                body.has_break = 1;
                body.break_start_time = formatTimeToSeconds(payload.break_start_time);
                body.break_end_time = formatTimeToSeconds(payload.break_end_time);
            } else {
                body.has_break = 0;
            }

            if (editingItem) {
                return await updateShiftType(body);
            } else {
                return await createShiftType(body);
            }
        },
        onSuccess: () => {
            toast.success(editingItem ? "Shift berhasil diperbarui" : "Shift berhasil ditambahkan");
            invalidateAllShiftQueries();
            closeDialog();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan shift");
        },
    });

    const disableMutation = useMutation({
        mutationFn: (name: string) => deleteShiftType(name),
        onSuccess: () => {
            toast.success("Shift berhasil dinonaktifkan");
            invalidateAllShiftQueries();
            setDisableTarget(null);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan shift");
            setDisableTarget(null);
        },
    });

    const activateMutation = useMutation({
        mutationFn: (name: string) => activateShiftType(name),
        onSuccess: () => {
            toast.success("Shift berhasil diaktifkan kembali");
            invalidateAllShiftQueries();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal mengaktifkan shift");
        },
    });

    const openCreateDialog = () => {
        setEditingItem(null);
        setForm(EMPTY_FORM);
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: ShiftType) => {
        setEditingItem(item);
        const hasBreak = !!(item.has_break || item.custom_has_break);
        const breakStart = item.break_start_time || item.custom_break_start_time;
        const breakEnd = item.break_end_time || item.custom_break_end_time;

        setForm({
            shift_name: item.name || "",
            start_time: formatDisplayTime(item.start_time),
            end_time: formatDisplayTime(item.end_time),
            has_break: hasBreak,
            break_start_time: breakStart ? formatDisplayTime(breakStart) : "12:00",
            break_end_time: breakEnd ? formatDisplayTime(breakEnd) : "13:00",
            late_entry_grace_period: (item.late_entry_grace_period ?? 15).toString(),
        });
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingItem(null);
        setForm(EMPTY_FORM);
    };

    const handleSave = () => {
        saveMutation.mutate(form);
    };

    const shiftList = Array.isArray(shifts) ? shifts : [];
    const filtered = shiftList.filter((item) =>
        (item.name || "").toLowerCase().includes(search.toLowerCase())
    );

    const activeCount = shiftList.filter((item) => !item.disabled).length;
    const breakMinutes = form.has_break
        ? calculateMinutes(form.break_start_time, form.break_end_time)
        : null;

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                    <Input
                        placeholder="Cari jadwal shift..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 bg-card border-border"
                    />
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-muted-foreground bg-muted gap-1.5 px-3 py-1 shrink-0">
                        <Clock className="h-3.5 w-3.5" />
                        {isLoading ? "..." : activeCount} aktif
                    </Badge>
                    <Button onClick={openCreateDialog} className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-sm">
                        <Plus className="h-4 w-4" /> Tambah Shift
                    </Button>
                </div>
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/80">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Kode & Nama Shift</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Jam Operasional</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Waktu Istirahat / Grace Period</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Status</TableHead>
                            <TableHead className="text-right font-semibold text-muted-foreground">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                    <Clock className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">
                                        {search ? "Tidak ada jadwal shift yang cocok." : "Belum ada jenis shift."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((item) => {
                                const hasBreak = !!(item.has_break || item.custom_has_break);
                                const breakStart = item.break_start_time || item.custom_break_start_time;
                                const breakEnd = item.break_end_time || item.custom_break_end_time;
                                const breakDiff = hasBreak && breakStart && breakEnd
                                    ? calculateMinutes(breakStart, breakEnd)
                                    : null;

                                return (
                                    <TableRow
                                        key={item.name}
                                        className={`hover:bg-muted/50 transition-colors ${item.disabled ? "opacity-60" : ""}`}
                                    >
                                        <TableCell className="font-medium text-foreground">
                                            <div className="flex flex-col">
                                                <span className="font-semibold">{item.name}</span>
                                                <span className="text-xs text-muted-foreground font-normal">
                                                    {item.holiday_list ? `Kalender: ${item.holiday_list}` : "Jadwal Shift Kerja"}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {formatDisplayTime(item.start_time)} - {formatDisplayTime(item.end_time)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground text-xs">
                                            {hasBreak && breakStart && breakEnd ? (
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-mono font-medium text-foreground">
                                                        {formatDisplayTime(breakStart)} - {formatDisplayTime(breakEnd)}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {breakDiff !== null ? `${breakDiff} Menit` : "Istirahat"}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground">
                                                    Grace: {item.late_entry_grace_period || 0} Menit
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {item.disabled ? (
                                                <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-200">Nonaktif</Badge>
                                            ) : (
                                                <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200">Aktif</Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right space-x-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => openEditDialog(item)}
                                                className="hover:bg-blue-50 text-blue-600"
                                                title="Edit"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            {item.disabled ? (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => activateMutation.mutate(item.name)}
                                                    className="hover:bg-emerald-50 text-emerald-600"
                                                    title="Aktifkan Kembali"
                                                    disabled={activateMutation.isPending}
                                                >
                                                    <CheckCircle2 className="h-4 w-4" />
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => setDisableTarget(item)}
                                                    className="hover:bg-red-50 text-red-600"
                                                    title="Nonaktifkan"
                                                >
                                                    <Ban className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Create/Edit Shift Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setIsDialogOpen(true); }}>
                <DialogContent className="sm:max-w-[450px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl text-card-foreground">
                            {editingItem ? "Edit Jadwal Shift" : "Tambah Jadwal Shift"}
                        </DialogTitle>
                        <DialogDescription>
                            Atur jam kerja, waktu istirahat, dan toleransi keterlambatan untuk shift ini.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto px-1">
                        <div className="space-y-2">
                            <Label htmlFor="modal-shift-name">
                                Nama Shift <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="modal-shift-name"
                                value={form.shift_name}
                                onChange={(e) => setForm({ ...form, shift_name: e.target.value })}
                                placeholder="Cth: Reguler Pagi"
                                disabled={!!editingItem}
                                className="focus-visible:ring-[#CD4849]/30"
                            />
                            {editingItem && (
                                <p className="text-xs text-muted-foreground">
                                    Nama shift tidak dapat diubah karena merupakan identifier di sistem.
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="modal-start-time">
                                    Jam Masuk <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="modal-start-time"
                                    type="time"
                                    value={form.start_time}
                                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                                    className="focus-visible:ring-[#CD4849]/30 font-mono"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="modal-end-time">
                                    Jam Keluar <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="modal-end-time"
                                    type="time"
                                    value={form.end_time}
                                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                                    className="focus-visible:ring-[#CD4849]/30 font-mono"
                                />
                            </div>
                        </div>

                        {/* Break Time Section */}
                        <div className="border border-border/80 rounded-lg p-3.5 space-y-3 bg-muted/30">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="modal-has-break"
                                    checked={form.has_break}
                                    onCheckedChange={(checked) => setForm({ ...form, has_break: !!checked })}
                                />
                                <Label htmlFor="modal-has-break" className="text-sm font-medium cursor-pointer">
                                    Atur Jam Istirahat (Break Time)
                                </Label>
                            </div>

                            {form.has_break && (
                                <div className="space-y-3 pt-1">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <Label htmlFor="modal-break-start" className="text-xs text-muted-foreground">
                                                Mulai Istirahat
                                            </Label>
                                            <Input
                                                id="modal-break-start"
                                                type="time"
                                                value={form.break_start_time}
                                                onChange={(e) => setForm({ ...form, break_start_time: e.target.value })}
                                                className="focus-visible:ring-[#CD4849]/30 font-mono text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor="modal-break-end" className="text-xs text-muted-foreground">
                                                Selesai Istirahat
                                            </Label>
                                            <Input
                                                id="modal-break-end"
                                                type="time"
                                                value={form.break_end_time}
                                                onChange={(e) => setForm({ ...form, break_end_time: e.target.value })}
                                                className="focus-visible:ring-[#CD4849]/30 font-mono text-sm"
                                            />
                                        </div>
                                    </div>
                                    {breakMinutes !== null && (
                                        <p className="text-xs text-muted-foreground">
                                            Durasi istirahat: <span className="font-semibold text-foreground">{breakMinutes} Menit</span>
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="modal-grace-period">
                                Toleransi Terlambat (Grace Period - Menit)
                            </Label>
                            <Input
                                id="modal-grace-period"
                                type="number"
                                min="0"
                                value={form.late_entry_grace_period}
                                onChange={(e) => setForm({ ...form, late_entry_grace_period: e.target.value })}
                                placeholder="15"
                                className="focus-visible:ring-[#CD4849]/30"
                            />
                            <p className="text-xs text-muted-foreground">
                                Karyawan yang absen dalam toleransi menit ini tidak ditandai terlambat.
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={closeDialog} className="hover:bg-muted">
                            Batal
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={saveMutation.isPending || !form.shift_name.trim()}
                            className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm"
                        >
                            {saveMutation.isPending ? "Menyimpan..." : "Simpan Shift"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disable Confirmation Alert Dialog */}
            <AlertDialog open={!!disableTarget} onOpenChange={(open) => { if (!open) setDisableTarget(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Nonaktifkan Shift?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Shift <strong>{disableTarget?.name}</strong> akan dinonaktifkan. Shift yang dinonaktifkan tidak akan dapat dipilih untuk penugasan shift karyawan baru.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => disableTarget?.name && disableMutation.mutate(disableTarget.name)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                            disabled={disableMutation.isPending}
                        >
                            {disableMutation.isPending ? "Menonaktifkan..." : "Nonaktifkan"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
