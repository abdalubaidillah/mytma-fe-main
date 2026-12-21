"use client";
/* eslint-disable react-hooks/static-components */

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Package, Clock, Users, Search, Plus, Eye, Pencil, Trash2, Download,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  AlertTriangle, Save, X,
} from "lucide-react";

import { STATUS_LABEL } from "./data";
import type { Peminjaman, Status } from "./data";
import s from "./daftar-peminjaman.module.css";
import { exportPeminjamanBulanan } from "@/lib/export-peminjaman";
import { peminjamanApi } from "@/lib/peminjaman-api";

type SortKey =
  | "aset"
  | "peminjam"
  | "tanggalPinjam"
  | "jatuhTempo"
  | "status";

type PendingSaveData = {
  id: string;
  aset: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
};

const PAGE_SIZES = [5, 10, 20, 50];

function formatTanggal(tanggal: string) {
  if (!tanggal) return "-";

  return new Date(tanggal + "T00:00:00").toLocaleDateString(
    "id-ID",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
}

export default function DaftarPeminjamanPage() {
  const [loans, setLoans] = useState<Peminjaman[]>([]);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{
    key: SortKey;
    dir: "asc" | "desc";
  } | null>(null);

  const [toast, setToast] = useState("");

  const [editingLoan, setEditingLoan] = useState<Peminjaman | null>(null);
  const [detailLoan, setDetailLoan] = useState<Peminjaman | null>(null);
  const [pendingDeleteLoan, setPendingDeleteLoan] =
    useState<Peminjaman | null>(null);
  const [pendingSaveData, setPendingSaveData] =
    useState<PendingSaveData | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const saveDialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    peminjamanApi.loans.list()
      .then(setLoans)
      .catch((error) => setToast(error.message));
  }, []);

  // Ringkasan peminjaman
  const stats = useMemo(
    () => ({
      aktif: loans.filter(
        (t) =>
          t.status === "dipinjam" ||
          t.status === "jatuh tempo"
      ).length,

      jatuhTempo: loans.filter(
        (t) => t.status === "jatuh tempo"
      ).length,

      menunggu: loans.filter(
        (t) => t.status === "menunggu"
      ).length,
    }),
    [loans]
  );

  // Pencarian, filter, dan pengurutan
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = loans.filter(
      (t) =>
        (!status || t.status === status) &&
        (
          !q ||
          t.aset.toLowerCase().includes(q) ||
          t.peminjam.toLowerCase().includes(q) ||
          t.kode.toLowerCase().includes(q)
        )
    );

    if (!sort) return list;

    const dir = sort.dir === "asc" ? 1 : -1;

    return [...list].sort(
      (a, b) =>
        String(a[sort.key]).localeCompare(
          String(b[sort.key]),
          "id"
        ) * dir
    );
  }, [loans, query, status, sort]);

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  // Shortcut pencarian Ctrl + K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Notifikasi otomatis hilang
  useEffect(() => {
    if (!toast) return;

    const id = setTimeout(() => setToast(""), 2000);

    return () => clearTimeout(id);
  }, [toast]);

  // Sorting
  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev?.key === key
        ? {
            key,
            dir: prev.dir === "asc" ? "desc" : "asc",
          }
        : { key, dir: "asc" }
    );
  };

  // Melihat detail peminjaman
  const handleDetail = (kode: string) => {
    const loan = loans.find((t) => t.kode === kode);

    if (!loan) return;

    setDetailLoan(loan);
    detailDialogRef.current?.showModal();
  };

  // Menutup detail peminjaman
  const closeDetail = () => {
    detailDialogRef.current?.close();
    setDetailLoan(null);
  };

  // Membuka form edit
  const handleEdit = (kode: string) => {
    const loan = loans.find((t) => t.kode === kode);

    if (!loan) return;

    setEditingLoan(loan);
    dialogRef.current?.showModal();
  };

  // Membuka konfirmasi hapus
  const handleDelete = (kode: string) => {
    const loan = loans.find((t) => t.kode === kode);

    if (!loan) return;

    setPendingDeleteLoan(loan);
    deleteDialogRef.current?.showModal();
  };

  // Konfirmasi hapus
  const confirmDelete = async () => {
    if (!pendingDeleteLoan) return;
    try {
      await peminjamanApi.loans.delete(pendingDeleteLoan.id);
      setLoans((prev) =>
        prev.filter((t) => t.id !== pendingDeleteLoan.id)
      );
      setToast("Peminjaman berhasil dihapus");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menghapus peminjaman");
      return;
    }

    setPendingDeleteLoan(null);
    deleteDialogRef.current?.close();
  };

  // Membatalkan hapus
  const cancelDelete = () => {
    deleteDialogRef.current?.close();
    setPendingDeleteLoan(null);
  };

  // Tambah atau edit peminjaman
  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const d = new FormData(e.currentTarget);

    const aset = String(d.get("aset") ?? "").trim();
    const peminjam = String(d.get("peminjam") ?? "").trim();
    const tanggalPinjam = String(d.get("tanggalPinjam") ?? "");
    const jatuhTempo = String(d.get("jatuhTempo") ?? "");

    if (!aset || !peminjam || !tanggalPinjam || !jatuhTempo) {
      return;
    }

    if (jatuhTempo < tanggalPinjam) {
      setToast(
        "Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam"
      );
      return;
    }

    // Jika sedang edit, tampilkan konfirmasi
    if (editingLoan) {
      setPendingSaveData({
        id: editingLoan.id,
        aset,
        peminjam,
        tanggalPinjam,
        jatuhTempo,
      });

      saveDialogRef.current?.showModal();
      return;
    }

    // Jika tambah peminjaman baru, langsung simpan
    try {
      const baru = await peminjamanApi.loans.create({
        aset,
        peminjam,
        tanggalPinjam,
        jatuhTempo,
      });
      setLoans((prev) => [baru, ...prev]);
      setToast("Peminjaman berhasil ditambahkan");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menambah peminjaman");
      return;
    }

    setPage(1);
    setQuery("");
    setStatus("");

    dialogRef.current?.close();
    formRef.current?.reset();
  };

  // Konfirmasi simpan perubahan
  const confirmSave = async () => {
    if (!pendingSaveData) return;
    try {
      const updated = await peminjamanApi.loans.update(
        pendingSaveData.id,
        pendingSaveData
      );
      setLoans((prev) =>
        prev.map((loan) =>
          loan.id === pendingSaveData.id ? updated : loan
        )
      );
      setToast("Peminjaman berhasil diubah");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal mengubah peminjaman");
      return;
    }

    setPendingSaveData(null);
    setEditingLoan(null);

    saveDialogRef.current?.close();
    dialogRef.current?.close();
    formRef.current?.reset();
  };

  // Membatalkan simpan
  const cancelSave = () => {
    saveDialogRef.current?.close();
    setPendingSaveData(null);
  };

  // Export laporan peminjaman bulan berjalan ke Excel
  const handleExport = async () => {
    const total = await exportPeminjamanBulanan(loans);

    setToast(
      total === 0
        ? "Tidak ada data peminjaman di bulan ini"
        : "Laporan bulan ini berhasil diexport"
    );
  };

  // Membuka form tambah
  const openAddDialog = () => {
    setEditingLoan(null);
    formRef.current?.reset();
    dialogRef.current?.showModal();
  };

  // Ikon sorting
  const sortIcon = (key: SortKey) => {
    if (sort?.key !== key) {
      return <ChevronsUpDown size={16} />;
    }

    return sort.dir === "asc"
      ? <ChevronUp size={16} />
      : <ChevronDown size={16} />;
  };

  const SortHead = ({
    k,
    label,
  }: {
    k: SortKey;
    label: string;
  }) => (
    <th
      aria-sort={
        sort?.key === k
          ? sort.dir === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button
        type="button"
        className={s.sortBtn}
        onClick={() => toggleSort(k)}
      >
        {label}
        {sortIcon(k)}
      </button>
    </th>
  );

  const statusClass: Record<Status, string> = {
    "jatuh tempo": s.jatuhTempo,
    dipinjam: s.dipinjam,
    menunggu: s.menunggu,
    ditolak: s.ditolak,
  };

  const showingFrom = filtered.length ? start + 1 : 0;
  const showingTo = start + rows.length;

  return (
    <div className={s.page}>

      {/* Ringkasan */}
      <section className={s.stats} aria-label="Ringkasan peminjaman">
        <StatCard
          icon={<Package size={16} />}
          title="Pinjaman aktif"
          sub="Sedang berjalan"
          value={stats.aktif}
        />

        <StatCard
          icon={<Clock size={16} />}
          title="Jatuh tempo"
          sub="Perlu dikembalikan"
          value={stats.jatuhTempo}
        />

        <StatCard
          icon={<Users size={16} />}
          title="Menunggu persetujuan"
          sub="Permintaan baru"
          value={stats.menunggu}
        />
      </section>

      {/* Toolbar */}
      <div className={s.toolbar}>
        <label className={`${s.field} ${s.search}`}>
          <Search size={16} />

          <input
            ref={searchRef}
            type="search"
            placeholder="Cari aset, peminjam, atau ID..."
            aria-label="Cari peminjaman"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>

        <label className={s.field}>
          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua status</option>
            <option value="jatuh tempo">Jatuh tempo</option>
            <option value="dipinjam">Dipinjam</option>
            <option value="menunggu">Menunggu</option>
          </select>
        </label>

        <div className={s.toolbarActions}>
          <button
            className={`${s.btn} ${s.ghost}`}
            type="button"
            onClick={handleExport}
          >
            <Download size={16} />
            Export Excel
          </button>

          <button
            className={s.btn}
            type="button"
            onClick={openAddDialog}
          >
            <Plus size={16} />
            Buat peminjaman
          </button>
        </div>
      </div>

      {/* Tabel */}
      <div className={s.tableCard}>
        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <SortHead k="aset" label="Nama Aset" />
                <SortHead k="peminjam" label="Peminjam" />
                <SortHead k="tanggalPinjam" label="Tanggal Pinjam" />
                <SortHead k="jatuhTempo" label="Jatuh Tempo" />
                <SortHead k="status" label="Status" />
                <th className={s.aksiHead}>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className={s.empty}>
                    Tidak ada peminjaman yang cocok.
                    Ubah kata kunci atau status.
                  </td>
                </tr>
              )}

              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div className={s.nameCell}>
                      <b>{t.aset}</b>
                      <small>{t.kode}</small>
                    </div>
                  </td>

                  <td>{t.peminjam}</td>

                  <td>{formatTanggal(t.tanggalPinjam)}</td>

                  <td>{formatTanggal(t.jatuhTempo)}</td>

                  <td>
                    <span className={`${s.badge} ${statusClass[t.status]}`}>
                      {STATUS_LABEL[t.status]}
                    </span>
                  </td>

                  <td>
                    <div className={s.actions}>
                      <button
                        type="button"
                        className={s.iconBtn}
                        aria-label={`Lihat ${t.kode}`}
                        title="Lihat detail"
                        onClick={() => handleDetail(t.kode)}
                      >
                        <Eye size={18} />
                      </button>

                      <button
                        type="button"
                        className={s.iconBtn}
                        aria-label={`Ubah ${t.kode}`}
                        title="Ubah"
                        onClick={() => handleEdit(t.kode)}
                      >
                        <Pencil size={18} />
                      </button>

                      <button
                        type="button"
                        className={`${s.iconBtn} ${s.danger}`}
                        aria-label={`Hapus ${t.kode}`}
                        title="Hapus"
                        onClick={() => handleDelete(t.kode)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className={s.foot}>
        <span className={s.showing}>
          Showing {showingFrom}-{showingTo} of {filtered.length} entries
        </span>

        <div className={s.footRight}>
          <label className={s.rowsPer}>
            <b>Rows per page</b>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>

          <b className={s.pageOf}>
            Page {current} of {pages}
          </b>

          <div className={s.pager}>
            <button
              type="button"
              disabled={current === 1}
              onClick={() => setPage(1)}
              aria-label="Halaman pertama"
            >
              <ChevronsLeft size={16} />
            </button>

            <button
              type="button"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              aria-label="Sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
              aria-label="Berikutnya"
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              disabled={current === pages}
              onClick={() => setPage(pages)}
              aria-label="Halaman terakhir"
            >
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Detail Peminjaman */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby="detail-loan-title"
        className={s.detailDialog}
        onClose={() => setDetailLoan(null)}
        onClick={(e) => {
          // Klik di area backdrop (di luar isi modal) menutup modal
          if (e.target === e.currentTarget) closeDetail();
        }}
      >
        <div className={s.detailHead}>
          <h2 id="detail-loan-title">Detail Peminjaman</h2>

          <button
            type="button"
            className={s.closeBtn}
            onClick={closeDetail}
            aria-label="Tutup"
          >
            <X size={20} />
          </button>
        </div>

        {detailLoan && (
          <div className={s.detailGrid}>
            <DetailItem label="Kode peminjaman" value={detailLoan.kode} />
            <DetailItem label="Nama peminjam" value={detailLoan.peminjam} />
            <DetailItem label="Nama aset" value={detailLoan.aset} />
            <DetailItem
              label="Status"
              value={STATUS_LABEL[detailLoan.status]}
            />
            <DetailItem
              label="Tanggal peminjaman"
              value={formatTanggal(detailLoan.tanggalPinjam)}
            />
            <DetailItem
              label="Batas pengembalian"
              value={formatTanggal(detailLoan.jatuhTempo)}
            />
          </div>
        )}

        <div className={s.detailFoot}>
          <button
            type="button"
            className={`${s.btn} ${s.ghost}`}
            onClick={closeDetail}
          >
            Tutup
          </button>
        </div>
      </dialog>

      {/* Modal Tambah / Edit Peminjaman */}
      <dialog
        ref={dialogRef}
        className={s.dialog}
        onClose={() => setEditingLoan(null)}
      >
        <form
          key={editingLoan?.id ?? "new"}
          ref={formRef}
          onSubmit={handleSave}
        >
          <h2>
            {editingLoan ? "Ubah peminjaman" : "Buat peminjaman"}
          </h2>

          <p>
            {editingLoan
              ? "Ubah informasi peminjaman aset."
              : "Masukkan informasi peminjaman aset."}
          </p>

          <label>
            Nama aset
            <input
              name="aset"
              placeholder="Contoh: Laptop Dell"
              required
              maxLength={60}
              defaultValue={editingLoan?.aset ?? ""}
            />
          </label>

          <label>
            Nama peminjam
            <input
              name="peminjam"
              placeholder="Masukkan nama peminjam"
              required
              maxLength={60}
              defaultValue={editingLoan?.peminjam ?? ""}
            />
          </label>

          <label>
            Tanggal pinjam
            <input
              name="tanggalPinjam"
              type="date"
              required
              defaultValue={editingLoan?.tanggalPinjam ?? ""}
            />
          </label>

          <label>
            Tanggal jatuh tempo
            <input
              name="jatuhTempo"
              type="date"
              required
              defaultValue={editingLoan?.jatuhTempo ?? ""}
            />
          </label>

          <div className={s.dlgActions}>
            <button
              type="button"
              className={`${s.btn} ${s.ghost}`}
              onClick={() => {
                dialogRef.current?.close();
                setEditingLoan(null);
              }}
            >
              Batal
            </button>

            <button type="submit" className={s.btn}>
              {editingLoan
                ? "Simpan perubahan"
                : "Simpan peminjaman"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal Konfirmasi Hapus */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-loan-title"
        className={s.confirmDialog}
        onClose={() => setPendingDeleteLoan(null)}
      >
        <div className={s.confirmBody}>
          <div className={s.confirmHead}>
            <div className={s.confirmIcon}>
              <AlertTriangle size={21} />
            </div>
            <h2 id="delete-loan-title" className={s.confirmTitle}>
              Konfirmasi Hapus
            </h2>
          </div>

          <p className={s.confirmText}>
            Apakah Anda yakin ingin menghapus peminjaman{" "}
            <strong>{pendingDeleteLoan?.kode}</strong> untuk aset{" "}
            <strong>{pendingDeleteLoan?.aset}</strong>?
          </p>

          <div className={s.confirmActions}>
            <button
              type="button"
              className={`${s.btn} ${s.ghost}`}
              onClick={cancelDelete}
            >
              Batal
            </button>
            <button type="button" className={s.btn} onClick={confirmDelete}>
              Ya, Hapus
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal Konfirmasi Simpan */}
      <dialog
        ref={saveDialogRef}
        aria-labelledby="save-loan-title"
        className={s.confirmDialog}
        onClose={() => setPendingSaveData(null)}
      >
        <div className={s.confirmBody}>
          <div className={s.confirmHead}>
            <div className={s.confirmIcon}>
              <Save size={21} />
            </div>
            <h2 id="save-loan-title" className={s.confirmTitle}>
              Konfirmasi Simpan
            </h2>
          </div>

          <p className={s.confirmText}>
            Apakah Anda yakin ingin menyimpan perubahan?
          </p>

          <div className={s.confirmActions}>
            <button
              type="button"
              className={`${s.btn} ${s.ghost}`}
              onClick={cancelSave}
            >
              Batal
            </button>
            <button type="button" className={s.btn} onClick={confirmSave}>
              Ya, Simpan
            </button>
          </div>
        </div>
      </dialog>

      {/* Notifikasi */}
      <div
        className={`${s.toast} ${toast ? s.show : ""}`}
        role="status"
      >
        {toast}
      </div>
    </div>
  );
}

// Komponen statistik
function StatCard({
  icon,
  title,
  sub,
  value,
}: {
  icon: ReactNode;
  title: string;
  sub: string;
  value: number;
}) {
  return (
    <div className={s.stat}>
      <div className={s.ic}>{icon}</div>

      <div>
        <b>{title}</b>
        <small>{sub}</small>
      </div>

      <span className={s.n}>{value}</span>
    </div>
  );
}

// Komponen satu item pada modal detail
function DetailItem({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div>
      <p className={s.detailLabel}>{label}</p>
      <p className={s.detailValue}>{value}</p>
    </div>
  );
}