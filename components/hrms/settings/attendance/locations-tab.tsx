"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Edit, Ban, Search, MapPin, LocateFixed } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
    fetchShiftLocations,
    createShiftLocation,
    updateShiftLocation,
    deleteShiftLocation,
    type ShiftLocation,
} from "@/lib/api-hrms";

const EMPTY_FORM = {
    location_name: "",
    latitude: "",
    longitude: "",
    checkin_radius: "100",
};

export default function LocationsTab() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isLocating, setIsLocating] = useState(false);
    const [editingItem, setEditingItem] = useState<ShiftLocation | null>(null);
    const [disableTarget, setDisableTarget] = useState<ShiftLocation | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);

    const { data: locations, isLoading } = useQuery({
        queryKey: ["locations", { include_disabled: 1 }],
        queryFn: () => fetchShiftLocations(true),
    });

    const saveMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (editingItem) {
                return await updateShiftLocation({
                    name: editingItem.name || "",
                    location_name: payload.location_name,
                    latitude: parseFloat(payload.latitude),
                    longitude: parseFloat(payload.longitude),
                    checkin_radius: parseInt(payload.checkin_radius) || 100,
                });
            }
            return await createShiftLocation({
                location_name: payload.location_name,
                latitude: parseFloat(payload.latitude),
                longitude: parseFloat(payload.longitude),
                checkin_radius: parseInt(payload.checkin_radius) || 100,
            });
        },
        onSuccess: () => {
            toast.success(editingItem ? "Lokasi berhasil diperbarui" : "Lokasi berhasil ditambahkan");
            queryClient.invalidateQueries({ queryKey: ["locations"] });
            queryClient.invalidateQueries({ queryKey: ["shift-locations"] });
            closeDialog();
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menyimpan lokasi");
        },
    });

    const disableMutation = useMutation({
        mutationFn: (name: string) => deleteShiftLocation(name),
        onSuccess: () => {
            toast.success("Lokasi berhasil dinonaktifkan");
            queryClient.invalidateQueries({ queryKey: ["locations"] });
            queryClient.invalidateQueries({ queryKey: ["shift-locations"] });
            setDisableTarget(null);
        },
        onError: (err: any) => {
            toast.error(err.message || "Gagal menonaktifkan lokasi");
            setDisableTarget(null);
        },
    });

    const openCreateDialog = () => {
        setEditingItem(null);
        setForm(EMPTY_FORM);
        setIsDialogOpen(true);
    };

    const openEditDialog = (item: ShiftLocation) => {
        setEditingItem(item);
        setForm({
            location_name: item.location_name || item.name || "",
            latitude: item.latitude?.toString() || "",
            longitude: item.longitude?.toString() || "",
            checkin_radius: item.checkin_radius?.toString() || "100",
        });
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingItem(null);
        setForm(EMPTY_FORM);
    };

    const getCurrentLocation = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation tidak didukung oleh browser Anda");
            return;
        }
        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setForm((prev) => ({
                    ...prev,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                }));
                setIsLocating(false);
                toast.success("Koordinat saat ini berhasil diterapkan");
            },
            (err) => {
                setIsLocating(false);
                toast.error(`Gagal mengambil koordinat: ${err.message}`);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSave = () => {
        if (!form.location_name.trim()) {
            toast.error("Nama lokasi wajib diisi");
            return;
        }
        if (form.latitude.trim() === "" || isNaN(parseFloat(form.latitude))) {
            toast.error("Latitude tidak valid");
            return;
        }
        if (form.longitude.trim() === "" || isNaN(parseFloat(form.longitude))) {
            toast.error("Longitude tidak valid");
            return;
        }
        saveMutation.mutate(form);
    };

    const filtered = (Array.isArray(locations) ? locations : []).filter((loc) =>
        (loc.location_name || loc.name || "").toLowerCase().includes(search.toLowerCase())
    );

    const activeCount = (Array.isArray(locations) ? locations : []).filter((loc) => !loc.custom_disabled).length;

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                    <Input
                        placeholder="Cari nama lokasi..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 bg-card border-border"
                    />
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-muted-foreground bg-muted gap-1.5 px-3 py-1 shrink-0">
                        <MapPin className="h-3.5 w-3.5" />
                        {isLoading ? "..." : activeCount} aktif
                    </Badge>
                    <Button onClick={openCreateDialog} className="bg-[#CD4849] hover:bg-[#B13540] text-white gap-2 shadow-sm">
                        <Plus className="h-4 w-4" /> Tambah Lokasi
                    </Button>
                </div>
            </div>

            <div className="border border-border rounded-xl overflow-hidden bg-card shadow-sm">
                <Table>
                    <TableHeader className="bg-muted/80">
                        <TableRow>
                            <TableHead className="font-semibold text-muted-foreground">Nama Lokasi</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Koordinat</TableHead>
                            <TableHead className="font-semibold text-muted-foreground">Radius</TableHead>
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
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                                    <TableCell><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                    <MapPin className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                                    <p className="font-medium">
                                        {search ? "Tidak ada lokasi yang cocok." : "Belum ada lokasi kerja."}
                                    </p>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((item) => (
                                <TableRow key={item.name} className={`hover:bg-muted/50 transition-colors ${item.custom_disabled ? "opacity-50" : ""}`}>
                                    <TableCell className="font-medium text-foreground flex items-center gap-2">
                                        <MapPin className="h-4 w-4 text-zinc-400" />
                                        {item.location_name || item.name || ""}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground text-xs font-mono">
                                        {item.latitude}, {item.longitude}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{item.checkin_radius || 100} Meter</TableCell>
                                    <TableCell>
                                        {item.custom_disabled ? (
                                            <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-200">Nonaktif</Badge>
                                        ) : (
                                            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200">Aktif</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right space-x-1">
                                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(item)} className="hover:bg-blue-50 text-blue-600" title="Edit">
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        {!item.custom_disabled && (
                                            <Button variant="ghost" size="icon" onClick={() => setDisableTarget(item)} className="hover:bg-red-50 text-red-600" title="Nonaktifkan">
                                                <Ban className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Create/Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setIsDialogOpen(true); }}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl text-card-foreground">
                            {editingItem ? "Ubah Lokasi Kerja" : "Tambah Lokasi Kerja"}
                        </DialogTitle>
                        <DialogDescription>
                            Tentukan titik koordinat dan radius untuk presensi lokasi ini.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="loc-name">
                                Nama Lokasi <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="loc-name"
                                value={form.location_name}
                                onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                                placeholder="Cth: Kantor Pusat Jakarta"
                                className="focus-visible:ring-[#CD4849]/30"
                            />
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>
                                    Titik Koordinat <span className="text-red-500">*</span>
                                </Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={getCurrentLocation}
                                    disabled={isLocating}
                                    className="h-6 text-xs text-[#CD4849] hover:text-[#B13540] hover:bg-[#CD4849]/10 gap-1 px-2"
                                >
                                    <LocateFixed className="h-3 w-3" />
                                    {isLocating ? "Mengambil..." : "Ambil Lokasi Saat Ini"}
                                </Button>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <Label htmlFor="loc-lat" className="text-xs text-muted-foreground">
                                        Latitude
                                    </Label>
                                    <Input
                                        id="loc-lat"
                                        type="number"
                                        step="any"
                                        value={form.latitude}
                                        onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                                        placeholder="-6.200000"
                                        className="focus-visible:ring-[#CD4849]/30 font-mono text-sm"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="loc-lng" className="text-xs text-muted-foreground">
                                        Longitude
                                    </Label>
                                    <Input
                                        id="loc-lng"
                                        type="number"
                                        step="any"
                                        value={form.longitude}
                                        onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                                        placeholder="106.816666"
                                        className="focus-visible:ring-[#CD4849]/30 font-mono text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="radius">Radius Toleransi (Meter)</Label>
                            <Input
                                id="radius"
                                type="number"
                                value={form.checkin_radius}
                                onChange={(e) => setForm({ ...form, checkin_radius: e.target.value })}
                                placeholder="100"
                                className="focus-visible:ring-[#CD4849]/30"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                                Radius maksimal karyawan bisa melakukan presensi.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={closeDialog} className="hover:bg-muted">Batal</Button>
                        <Button onClick={handleSave} disabled={saveMutation.isPending} className="bg-[#CD4849] hover:bg-[#B13540] text-white shadow-sm">
                            {saveMutation.isPending ? "Menyimpan..." : "Simpan Lokasi"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disable Confirmation */}
            <AlertDialog open={!!disableTarget} onOpenChange={(open) => { if (!open) setDisableTarget(null); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Nonaktifkan Lokasi?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Lokasi <strong>{disableTarget?.location_name || disableTarget?.name}</strong> akan dinonaktifkan.
                            Lokasi yang dinonaktifkan tidak akan bisa digunakan untuk presensi maupun assignment shift baru.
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
