"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Plus, CalendarDays, FileText } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";

import {
    fetchLeaveTypes,
    fetchEmployees,
    createLeaveApplication,
    type CreateLeavePayload,
} from "@/lib/api-hrms";

function calculateDays(from: string, to: string): number {
    if (!from || !to) return 0;
    const start = new Date(from);
    const end = new Date(to);
    if (end < start) return 0;
    // Count only weekdays (exclude Saturday=6, Sunday=0)
    let count = 0;
    const current = new Date(start);
    while (current <= end) {
        const day = current.getDay();
        if (day !== 0 && day !== 6) count++;
        current.setDate(current.getDate() + 1);
    }
    return count;
}

export default function LeaveRequestDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const queryClient = useQueryClient();

    const { data: leaveTypes } = useQuery({
        queryKey: ["leave-types"],
        queryFn: () => fetchLeaveTypes(),
        staleTime: 10 * 60 * 1000,
    });

    const { data: employees } = useQuery({
        queryKey: ["employees-list"],
        queryFn: () => fetchEmployees(),
        staleTime: 5 * 60 * 1000,
    });

    const [form, setForm] = useState<CreateLeavePayload>({
        employee: "",
        leave_type: "",
        from_date: "",
        to_date: "",
        description: "",
    });

    const duration = useMemo(
        () => calculateDays(form.from_date, form.to_date),
        [form.from_date, form.to_date]
    );

    const selectedLeaveType = useMemo(
        () => leaveTypes?.find((lt) => lt.name === form.leave_type),
        [leaveTypes, form.leave_type]
    );

    const selectedEmployee = useMemo(
        () => employees?.find((emp) => emp.name === form.employee),
        [employees, form.employee]
    );

    const mutation = useMutation({
        mutationFn: createLeaveApplication,
        onSuccess: () => {
            toast.success("Pengajuan cuti berhasil dikirim");
            queryClient.invalidateQueries({ queryKey: ["leave-list"] });
            queryClient.invalidateQueries({ queryKey: ["leave-count"] });
            queryClient.invalidateQueries({ queryKey: ["leave-applications-list"] });
            queryClient.invalidateQueries({ queryKey: ["leave-stats"] });
            queryClient.invalidateQueries({ queryKey: ["approvals-inbox"] });
            onOpenChange(false);
            setForm({
                employee: "",
                leave_type: "",
                from_date: "",
                to_date: "",
                description: "",
            });
        },
        onError: (error: Error) => {
            toast.error(`Gagal mengajukan cuti: ${error.message}`);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.employee) {
            toast.error("Pilih karyawan terlebih dahulu");
            return;
        }
        if (!form.leave_type) {
            toast.error("Pilih jenis cuti");
            return;
        }
        if (!form.from_date || !form.to_date) {
            toast.error("Tanggal mulai dan selesai wajib diisi");
            return;
        }
        if (new Date(form.to_date) < new Date(form.from_date)) {
            toast.error("Tanggal selesai harus setelah tanggal mulai");
            return;
        }
        if (duration <= 0) {
            toast.error("Durasi cuti tidak valid");
            return;
        }

        mutation.mutate({
            ...form,
            status: "Open",
        });
    };

    const updateField = (key: keyof CreateLeavePayload, value: string) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button className="gap-2 bg-red-600 hover:bg-red-700 text-white">
                    <Plus className="h-4 w-4" />
                    Ajukan Cuti
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Form Pengajuan Cuti
                    </DialogTitle>
                    <DialogDescription>
                        Isi formulir pengajuan cuti berikut. Pengajuan akan diproses oleh admin.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        {/* Employee */}
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right text-sm">Karyawan</Label>
                            <Combobox
                                value={form.employee}
                                onChange={(v) => updateField("employee", v as string)}
                                placeholder="Pilih karyawan"
                                className="col-span-3"
                                options={employees?.filter((e) => e.status === "Active").map((emp) => ({
                                    label: `${emp.employee_name} (${emp.name})`,
                                    value: emp.name,
                                })) || []}
                            />
                        </div>

                        {/* Leave Type */}
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right text-sm">Jenis Cuti</Label>
                            <Combobox
                                value={form.leave_type}
                                onChange={(v) => updateField("leave_type", v as string)}
                                placeholder="Pilih jenis cuti"
                                className="col-span-3"
                                options={leaveTypes?.map((lt) => ({
                                    label: `${lt.name}${lt.max_leaves_allowed ? ` (Maks: ${lt.max_leaves_allowed} hari)` : ""}`,
                                    value: lt.name,
                                })) || []}
                            />
                        </div>

                        {/* Date Range */}
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right text-sm">Tanggal Mulai</Label>
                            <Input
                                type="date"
                                value={form.from_date}
                                onChange={(e) => {
                                    updateField("from_date", e.target.value);
                                    // Auto-set to_date if empty
                                    if (!form.to_date) {
                                        updateField("to_date", e.target.value);
                                    }
                                }}
                                className="col-span-3"
                            />
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right text-sm">Tanggal Selesai</Label>
                            <Input
                                type="date"
                                value={form.to_date}
                                min={form.from_date}
                                onChange={(e) => updateField("to_date", e.target.value)}
                                className="col-span-3"
                            />
                        </div>

                        {/* Description / Reason */}
                        <div className="grid grid-cols-4 items-start gap-4">
                            <Label className="text-right text-sm pt-2">Keterangan</Label>
                            <Textarea
                                value={form.description || ""}
                                onChange={(e) => updateField("description", e.target.value)}
                                className="col-span-3 min-h-[80px]"
                                placeholder="Alasan atau keterangan cuti..."
                            />
                        </div>

                        {/* Summary Preview */}
                        {(form.from_date && form.to_date && duration > 0) && (
                            <>
                                <Separator />
                                <div className="rounded-lg border p-4 bg-muted/30">
                                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                                        <CalendarDays className="h-4 w-4" />
                                        Ringkasan Pengajuan
                                    </h4>
                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                        {selectedEmployee && (
                                            <div>
                                                <span className="text-muted-foreground">Karyawan:</span>
                                                <p className="font-medium">{selectedEmployee.employee_name}</p>
                                            </div>
                                        )}
                                        {selectedLeaveType && (
                                            <div>
                                                <span className="text-muted-foreground">Jenis:</span>
                                                <p>
                                                    <Badge variant="secondary" className="font-normal">
                                                        {selectedLeaveType.name}
                                                    </Badge>
                                                </p>
                                            </div>
                                        )}
                                        <div>
                                            <span className="text-muted-foreground">Periode:</span>
                                            <p className="font-medium">
                                                {new Date(form.from_date).toLocaleDateString("id-ID", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                                {" — "}
                                                {new Date(form.to_date).toLocaleDateString("id-ID", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                })}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Durasi:</span>
                                            <p className="text-lg font-bold text-red-600">
                                                {duration} hari
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={mutation.isPending}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            {mutation.isPending ? "Mengirim..." : "Ajukan Cuti"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
