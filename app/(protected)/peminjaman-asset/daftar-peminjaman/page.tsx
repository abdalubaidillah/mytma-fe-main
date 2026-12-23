"use client";
/* eslint-disable react-hooks/static-components */

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Package, Clock, Users, Search, Plus, Download,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
<<<<<<< HEAD
  X,
=======
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
} from "lucide-react";

import { STATUS_LABEL } from "./data";
import type { Peminjaman, Status } from "./data";
import s from "./daftar-peminjaman.module.css";
import { exportPeminjamanBulanan } from "@/lib/export-peminjaman";
import { peminjamanApi } from "@/lib/peminjaman-api";
import useProfile from "@/hooks/zustand/use-profile";

type SortKey =
  | "aset"
  | "peminjam"
  | "tanggalPinjam"
  | "jatuhTempo"
  | "status";

<<<<<<< HEAD
=======
type Alat = { id: string; nama: string; stok: number };

>>>>>>> f8946219a0517e317a8c620d454690669e58891f
const PAGE_SIZES = [5, 10, 20, 50];

// Garis kotak untuk dropdown alat dan kolom alasan
const KOTAK_STYLE = {
  width: "100%",
  border: "1px solid var(--border)",
  borderRadius: 10,
  padding: "10px 12px",
  backgroundColor: "transparent",
};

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

// Tanggal hari ini (waktu lokal) dalam format YYYY-MM-DD
function hariIni() {
  const d = new Date();
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tanggal = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${tanggal}`;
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
  const [selectedAset, setSelectedAset] = useState("");
  const [assets, setAssets] = useState<Alat[]>([]);
  const [tglPinjam, setTglPinjam] = useState("");

<<<<<<< HEAD
  const [detailLoan, setDetailLoan] = useState<Peminjaman | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
=======
  // Nama karyawan dari akun yang sedang login
  const { profile } = useProfile();
  const namaLogin = profile?.employee?.employee_name ?? "";

  const dialogRef = useRef<HTMLDialogElement>(null);
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    peminjamanApi.loans.list()
      .then(setLoans)
      .catch((error) => setToast(error.message));
  }, []);

  // Ambil asset berstatus "tersedia" dari fitur Asset
  const muatAsset = () => {
    peminjamanApi.assets
      .list()
      .then((data) =>
        setAssets(
          data
            .filter((a) => a.status === "tersedia")
            .map((a) => ({ id: a.kode, nama: a.nama, stok: a.jumlah }))
        )
      )
      .catch((error) => setToast(error.message));
  };

  useEffect(muatAsset, []);

  // Stok tersedia = stok awal dikurangi yang sedang dipinjam/menunggu.
  const pilihanAlat: Alat[] = assets.map((a) => {
    const terpakai = loans
      .filter(
        (l) =>
          l.aset === a.nama &&
          l.status !== "ditolak"
      )
      .reduce((total, l) => total + Number(l.jumlah ?? 1), 0);

    return { ...a, stok: a.stok - terpakai };
  }).filter((a) => a.stok > 0);

  const stokDipilih = pilihanAlat.find(
    (a) => a.nama === selectedAset
  )?.stok;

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

<<<<<<< HEAD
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

=======
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
  // Tambah peminjaman
  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const d = new FormData(e.currentTarget);

    const aset = String(d.get("aset") ?? "").trim();
    const peminjam = namaLogin;
    const tanggalPinjam = String(d.get("tanggalPinjam") ?? "");
    const jatuhTempo = String(d.get("jatuhTempo") ?? "");
    const jumlah = Number(d.get("jumlah"));
    const alasan = String(d.get("alasan") ?? "").trim();

    if (!aset || !peminjam || !tanggalPinjam || !jatuhTempo || !alasan) {
      setToast("Semua kolom wajib diisi");
      return;
    }

    if (
      !Number.isInteger(jumlah) ||
      jumlah < 1 ||
      jumlah > (stokDipilih ?? 0)
    ) {
      setToast("Jumlah asset tidak sesuai stok yang tersedia");
      return;
    }

    if (tanggalPinjam < hariIni() || jatuhTempo < hariIni()) {
      setToast("Tanggal tidak boleh sebelum hari ini");
      return;
    }

    if (jatuhTempo < tanggalPinjam) {
      setToast(
        "Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam"
      );
      return;
    }

<<<<<<< HEAD
    // Simpan peminjaman baru
=======
    const payload = {
      aset,
      peminjam,
      tanggalPinjam,
      jatuhTempo,
      jumlah,
      alasan,
    };

>>>>>>> f8946219a0517e317a8c620d454690669e58891f
    try {
      const baru = await peminjamanApi.loans.create(payload);
      setLoans((prev) => [baru, ...prev]);
      setToast("Peminjaman berhasil ditambahkan");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menambah peminjaman");
      return;
    }

    setPage(1);
    setQuery("");
    setStatus("");
    setSelectedAset("");

    dialogRef.current?.close();
    formRef.current?.reset();
  };

  // Export laporan peminjaman bulan berjalan ke Excel
  const handleExport = async () => {
    // Kirim status yang sedang dipilih di filter
    const total = await exportPeminjamanBulanan(loans, status);

    setToast(
      total === 0
        ? "Tidak ada data untuk status ini di bulan ini"
        : "Laporan bulan ini berhasil diexport"
    );
  };

  // Membuka form tambah
  const openAddDialog = () => {
<<<<<<< HEAD
=======
    setSelectedAset("");
    setTglPinjam("");
    muatAsset();
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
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
            <option value="ditolak">Ditolak</option>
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
          <table style={{ tableLayout: "fixed", width: "100%" }}>
            <colgroup>
              <col style={{ width: "28%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>

            <thead>
              <tr>
                <SortHead k="aset" label="Nama Aset" />
                <SortHead k="peminjam" label="Peminjam" />
                <SortHead k="tanggalPinjam" label="Tanggal Pinjam" />
                <SortHead k="jatuhTempo" label="Jatuh Tempo" />
                <SortHead k="status" label="Status" />
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className={s.empty}>
                    Tidak ada peminjaman yang cocok.
                    Ubah kata kunci atau status.
                  </td>
                </tr>
              )}

              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <button
                      type="button"
                      className={s.nameCell}
                      onClick={() => handleDetail(t.kode)}
                      title="Lihat detail"
                      style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer" }}
                    >
                      <b>{t.aset}</b>
                      <small>{t.kode}</small>
                    </button>
                  </td>

                  <td>{t.peminjam}</td>

                  <td>{formatTanggal(t.tanggalPinjam)}</td>

                  <td>{formatTanggal(t.jatuhTempo)}</td>

                  <td>
                    <span className={`${s.badge} ${statusClass[t.status]}`}>
                      {STATUS_LABEL[t.status]}
                    </span>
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

<<<<<<< HEAD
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
              value={
                <span className={`${s.badge} ${statusClass[detailLoan.status]}`}>
                  {STATUS_LABEL[detailLoan.status]}
                </span>
              }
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

=======
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
      {/* Modal Tambah Peminjaman */}
      <dialog
        ref={dialogRef}
        className={s.dialog}
      >
        <form
          ref={formRef}
          onSubmit={handleSave}
        >
<<<<<<< HEAD
          <h2>Buat peminjaman</h2>

          <p>Masukkan informasi peminjaman aset.</p>
=======
          <h2>
            Buat peminjaman
          </h2>

          <p>
            Masukkan informasi peminjaman aset.
          </p>
>>>>>>> f8946219a0517e317a8c620d454690669e58891f

          <label>
            Nama asset
            <select
              name="aset"
              required
<<<<<<< HEAD
              maxLength={60}
=======
              style={KOTAK_STYLE}
              value={selectedAset}
              onChange={(e) => setSelectedAset(e.target.value)}
            >
              <option value="">Pilih asset</option>
              {pilihanAlat.map((a) => (
                <option key={a.id} value={a.nama}>
                  {a.nama} (tersedia {a.stok})
                </option>
              ))}
            </select>
          </label>

          <label>
            Jumlah
            <input
              name="jumlah"
              type="number"
              required
              min={1}
              max={stokDipilih}
              defaultValue={1}
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
            />
          </label>

          <label>
            Nama peminjam
            <input
              name="peminjam"
<<<<<<< HEAD
              placeholder="Masukkan nama peminjam"
              required
              maxLength={60}
=======
              value={namaLogin}
              readOnly
              aria-readonly="true"
              tabIndex={-1}
              onFocus={(e) => e.target.blur()}
              style={{
                cursor: "default",
                userSelect: "none",
                caretColor: "transparent",
              }}
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
            />
          </label>

          <label>
            Tanggal pinjam
            <input
              name="tanggalPinjam"
              type="date"
              min={hariIni()}
              onChange={(e) => setTglPinjam(e.target.value)}
              required
            />
          </label>

          <label>
            Tanggal jatuh tempo
            <input
              name="jatuhTempo"
              type="date"
              min={tglPinjam > hariIni() ? tglPinjam : hariIni()}
              required
<<<<<<< HEAD
=======
            />
          </label>

          <label>
            Alasan peminjaman
            <textarea
              name="alasan"
              style={KOTAK_STYLE}
              placeholder="Contoh: Laptop untuk deploy dan testing aplikasi"
              required
              rows={3}
              maxLength={200}
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
            />
          </label>

          <div className={s.dlgActions}>
            <button
              type="button"
              className={`${s.btn} ${s.ghost}`}
<<<<<<< HEAD
              onClick={() => dialogRef.current?.close()}
=======
              onClick={() => {
                dialogRef.current?.close();
              }}
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
            >
              Batal
            </button>

            <button type="submit" className={s.btn}>
              Simpan peminjaman
            </button>
          </div>
        </form>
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
<<<<<<< HEAD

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
      {/* div, bukan p, supaya badge status valid di dalamnya */}
      <div className={s.detailLabel}>{label}</div>
      <div className={s.detailValue}>{value}</div>
    </div>
  );
}
=======
>>>>>>> f8946219a0517e317a8c620d454690669e58891f
