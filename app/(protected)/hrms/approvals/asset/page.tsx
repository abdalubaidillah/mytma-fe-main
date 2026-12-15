
"use client";

import { useEffect, useState } from "react";
import {
  Search,
  Filter,
  FileText,
  X,
  Clock,
  Package,
  CalendarDays,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import { peminjamanApi } from "@/lib/peminjaman-api";

type ApprovalStatus = "Pending" | "Approved" | "Rejected";

type ApprovalData = {
  id: string;
  loanId: string;
  aset: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
  employee_name: string;
  employee_id: string;
  asset_name: string;
  submitted_on: string;
  status: ApprovalStatus;
  reason: string;
};

type LoanApprovalItem = {
  id: string;
  aset: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
  status: string;
};

export default function AssetApprovalPage() {
  const [statusTab, setStatusTab] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRequest, setSelectedRequest] =
    useState<ApprovalData | null>(null);
  const [comment, setComment] = useState("");
  const [confirmAction, setConfirmAction] =
    useState<ApprovalStatus | null>(null);

  const [data, setData] = useState<ApprovalData[]>([]);
  useEffect(() => {
    let active = true;

    peminjamanApi.loans.list()
      .then((loans: LoanApprovalItem[]) => {
        if (!active) return;

        setData(loans.map((loan) => ({
          id: loan.id,
          loanId: loan.id,
          aset: loan.aset,
          peminjam: loan.peminjam,
          tanggalPinjam: loan.tanggalPinjam,
          jatuhTempo: loan.jatuhTempo,
          employee_name: loan.peminjam,
          employee_id: "-",
          asset_name: loan.aset,
          submitted_on: loan.tanggalPinjam,
          status:
            loan.status === "dipinjam"
              ? "Approved"
              : loan.status === "ditolak" || loan.status === "rejected"
              ? "Rejected"
              : "Pending",
          reason: "Permintaan peminjaman asset.",
        })));
      })
      .catch(() => setData([]));

    return () => {
      active = false;
    };
  }, []);

  const filteredData = data.filter((item) => {
    const matchesStatus =
      statusTab === "all" ||
      (statusTab === "pending" && item.status === "Pending") ||
      (statusTab === "approved" && item.status === "Approved") ||
      (statusTab === "rejected" && item.status === "Rejected");

    const matchesSearch =
      item.employee_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.employee_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.asset_name.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const getAvatarColor = (name: string) => {
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-purple-500",
      "bg-yellow-500",
      "bg-pink-500",
    ];

    return colors[name.charCodeAt(0) % colors.length];
  };

  const getStatusLabel = (status: ApprovalStatus) => {
    if (status === "Approved") return "Disetujui";
    if (status === "Rejected") return "Ditolak";
    return "Menunggu";
  };

  const handleApproval = async () => {
    if (!selectedRequest || !confirmAction) return;
    try {
      await peminjamanApi.loans.update(selectedRequest.loanId, {
        aset: selectedRequest.aset,
        peminjam: selectedRequest.peminjam,
        tanggalPinjam: selectedRequest.tanggalPinjam,
        jatuhTempo: selectedRequest.jatuhTempo,
        status: confirmAction === "Approved"
          ? "dipinjam"
          : "ditolak",
      });

      setData((previousData) =>
        previousData.map((item) =>
          item.id === selectedRequest.id
            ? { ...item, status: confirmAction }
            : item
        )
      );

      setSelectedRequest(null);
      setConfirmAction(null);
      setComment("");
    } catch (error) {
      setComment(error instanceof Error ? error.message : "Gagal memproses persetujuan");
    }
  };

  const closeDetail = () => {
    setSelectedRequest(null);
    setConfirmAction(null);
    setComment("");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Pusat Persetujuan Asset
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Satu kotak masuk terpadu untuk semua persetujuan peminjaman asset.
        </p>
      </div>

      {/* TABS */}
      <Tabs
        value={statusTab}
        onValueChange={setStatusTab}
        className="w-full"
      >
        <TabsList className="mb-4">
          <TabsTrigger value="pending">Menunggu</TabsTrigger>
          <TabsTrigger value="approved">Disetujui</TabsTrigger>
          <TabsTrigger value="rejected">Ditolak</TabsTrigger>
          <TabsTrigger value="all">Semua</TabsTrigger>
        </TabsList>

        {/* TABLE */}
        <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
          <div className="flex items-center gap-2 border-b border-border p-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                placeholder="Cari Peminjam..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-background pl-9"
              />
            </div>

            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="bg-background hover:bg-background">
                <TableHead>Peminjam</TableHead>
                <TableHead>Tanggal Pengajuan</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredData.length > 0 ? (
                filteredData.map((item) => (
                  <TableRow
                    key={item.id}
                    className="bg-background hover:bg-muted/30"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar
                          className={`h-9 w-9 text-white ${getAvatarColor(item.employee_name)}`}
                        >
                          <AvatarFallback className="bg-transparent text-white">
                            {item.employee_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>

                        <div>
                          <p className="font-semibold">
                            {item.employee_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.employee_id}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {item.submitted_on}
                    </TableCell>

                    <TableCell className="font-medium">
                      {item.asset_name}
                    </TableCell>

                    <TableCell>
                      <span
                        className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
                          item.status === "Approved"
                            ? "bg-green-500/10 text-green-600 dark:text-green-400"
                            : item.status === "Rejected"
                            ? "bg-red-500/10 text-red-600 dark:text-red-400"
                            : "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
                        }`}
                      >
                        {getStatusLabel(item.status)}
                      </span>
                    </TableCell>

                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedRequest(item);
                          setComment("");
                        }}
                        title="Lihat detail"
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Tidak ada data peminjaman asset.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Tabs>

      {/* DETAIL MODAL */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-3"
          onClick={closeDetail}
        >
          <div
            className="flex w-[560px] max-w-[calc(100vw-24px)] max-h-[88vh] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER MODAL */}
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-bold">
                Detail Permintaan Persetujuan
              </h2>

              <button
                onClick={closeDetail}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* BODY */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">

              {/* INFORMASI KARYAWAN */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold">
                  Informasi Karyawan
                </h3>

                <div className="flex items-center gap-3">
                  <Avatar
                    className={`h-10 w-10 text-sm text-white ${getAvatarColor(selectedRequest.employee_name)}`}
                  >
                    <AvatarFallback className="bg-transparent text-white">
                      {selectedRequest.employee_name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>

                  <div>
                    <p className="text-sm font-bold">
                      {selectedRequest.employee_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedRequest.employee_id}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Jenis Permintaan
                    </p>
                    <p className="text-sm">
                      Peminjaman Asset
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Status Saat ini
                    </p>

                    <span
                      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
                        selectedRequest.status === "Approved"
                          ? "bg-green-500/10 text-green-600 dark:text-green-400"
                          : selectedRequest.status === "Rejected"
                          ? "bg-red-500/10 text-red-600 dark:text-red-400"
                          : "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
                      }`}
                    >
                      {getStatusLabel(selectedRequest.status)}
                    </span>
                  </div>
                </div>
              </section>

              {/* TANGGAL */}
              <section className="space-y-1">
                <h3 className="text-xs font-semibold text-muted-foreground">
                  Waktu/Tanggal
                </h3>

                <div className="flex items-center gap-2 text-sm">
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                  {selectedRequest.submitted_on}
                </div>
              </section>

              {/* DETAIL ASSET */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold">
                  Detail Asset yang Diminta
                </h3>

                <div className="rounded-lg border border-border bg-card p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <Package className="h-4 w-4 text-muted-foreground" />
                    </div>

                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Nama Asset
                      </p>
                      <p className="text-sm font-semibold">
                        {selectedRequest.asset_name}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3">
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Peminjam
                      </p>
                      <p className="mt-1 text-xs font-medium">
                        {selectedRequest.employee_name}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        ID Karyawan
                      </p>
                      <p className="mt-1 text-xs font-medium">
                        {selectedRequest.employee_id}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* ALASAN */}
              <section className="space-y-1">
                <h3 className="text-xs font-semibold">
                  Alasan
                </h3>
                <p className="text-sm leading-relaxed">
                  {selectedRequest.reason}
                </p>
              </section>

              {/* HISTORI */}
              <section className="space-y-2">
                <h3 className="text-sm font-bold">
                  Histori Persetujuan
                </h3>

                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <Clock className="h-5 w-5 shrink-0" />
                    <div className="mt-1 w-px flex-1 bg-border" />
                  </div>

                  <div className="space-y-1 pb-2">
                    <p className="text-xs font-medium">
                      Permintaan dibuat
                    </p>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {selectedRequest.submitted_on} - Permintaan dibuat
                      oleh {selectedRequest.employee_name}
                    </p>

                    <p className="text-[11px] text-muted-foreground">
                      Menunggu persetujuan
                    </p>
                  </div>
                </div>
              </section>

              {/* KOMENTAR */}
              <section>
                <Input
                  placeholder="Tambahkan Komentar"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="h-9 bg-background text-xs"
                />
              </section>
            </div>

            {/* FOOTER */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-background px-4 py-3">
              <Button
                onClick={() => setConfirmAction("Rejected")}
                disabled={selectedRequest.status !== "Pending"}
                className="h-9 min-w-[105px] rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
              >
                Tolak
              </Button>

              <Button
                onClick={() => setConfirmAction("Approved")}
                disabled={selectedRequest.status !== "Pending"}
                className="h-9 min-w-[105px] rounded-lg bg-green-600 px-4 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-40"
              >
                Setujui
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* KONFIRMASI */}
      {confirmAction && selectedRequest && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 p-3"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="w-full max-w-[320px] rounded-xl border border-border bg-background p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold">
              Konfirmasi {confirmAction === "Approved" ? "Persetujuan" : "Penolakan"}
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {confirmAction === "Approved"
                ? "Apakah Anda yakin ingin menyetujui peminjaman asset ini?"
                : "Apakah Anda yakin ingin menolak peminjaman asset ini?"}
            </p>

            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction(null)}
                className="h-8 px-3 text-xs"
              >
                Batal
              </Button>

              <Button
                size="sm"
                onClick={handleApproval}
                className={`h-8 px-3 text-xs font-semibold text-white ${
                  confirmAction === "Approved"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                Ya, {confirmAction === "Approved" ? "Setujui" : "Tolak"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
