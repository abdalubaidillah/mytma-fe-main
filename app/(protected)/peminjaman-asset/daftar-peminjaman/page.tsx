"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Package, Clock, Users, Search, Plus, Eye, Pencil, Trash2,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from "lucide-react";

import { STATUS_LABEL, buildInitialLoans } from "./data";
import type { Peminjaman, Status } from "./data";
import s from "./daftar-peminjaman.module.css";

type SortKey = "aset" | "peminjam" | "tanggalPinjam" | "jatuhTempo" | "status";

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
  // TODO backend: ganti dengan fetch dari API
  const [loans, setLoans] = useState<Peminjaman[]>(buildInitialLoans);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [toast, setToast] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Ringkasan peminjaman
  const stats = useMemo(
    () => ({
      aktif: loans.filter(
        (t) => t.status === "dipinjam" || t.status === "jatuh tempo"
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
      (a, b) => String(a[sort.key]).localeCompare(String(b[sort.key]), "id") * dir
    );
  }, [loans, query, status, sort]);

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  // Shortcut pencarian (Ctrl+K)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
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

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev?.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
    );
  };

  // Aksi baris
  const handleMenuAction = (
    act: "detail" | "ubah" | "hapus",
    kode: string
  ) => {
    if (act === "hapus") {
      // TODO backend: DELETE /api/peminjaman/:kode
      setLoans((prev) => prev.filter((t) => t.kode !== kode));
      setToast("Peminjaman dihapus");
    } else {
      // TODO: arahkan ke halaman detail / form ubah
      setToast(
        act === "detail"
          ? "Detail peminjaman belum tersedia"
          : "Ubah peminjaman belum tersedia"
      );
    }
  };

  // Tambah peminjaman
  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const d = new FormData(e.currentTarget);

    const aset = String(d.get("aset") ?? "").trim();
    const peminjam = String(d.get("peminjam") ?? "").trim();
    const tanggalPinjam = String(d.get("tanggalPinjam") ?? "");
    const jatuhTempo = String(d.get("jatuhTempo") ?? "");

    if (jatuhTempo < tanggalPinjam) {
      setToast("Tanggal jatuh tempo tidak boleh sebelum tanggal pinjam");
      return;
    }

    // TODO backend: POST /api/peminjaman
    setLoans((prev) => {
      const max = Math.max(
        0,
        ...prev.map((t) => Number(t.kode.replace(/\D/g, "")))
      );

      const baru: Peminjaman = {
        id: String(Date.now()),
        aset,
        kode: "PJM-" + String(max + 1).padStart(3, "0"),
        peminjam,
        tanggalPinjam,
        jatuhTempo,
        status: "menunggu",
      };

      return [baru, ...prev];
    });

    setPage(1);
    dialogRef.current?.close();
    formRef.current?.reset();
    setToast("Peminjaman berhasil ditambahkan");
  };

  const statusClass: Record<Status, string> = {
    "jatuh tempo": s.jatuhTempo,
    dipinjam: s.dipinjam,
    menunggu: s.menunggu,
  };

  const sortIcon = (key: SortKey) => {
    if (sort?.key !== key) return <ChevronsUpDown size={16} />;
    return sort.dir === "asc" ? <ChevronUp size={16} /> : <ChevronDown size={16} />;
  };

  const SortHead = ({ k, label }: { k: SortKey; label: string }) => (
    <th aria-sort={sort?.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className={s.sortBtn} onClick={() => toggleSort(k)}>
        {label}
        {sortIcon(k)}
      </button>
    </th>
  );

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

        <button
          className={s.btn}
          type="button"
          onClick={() => {
            formRef.current?.reset();
            dialogRef.current?.showModal();
          }}
        >
          <Plus size={16} />
          Buat peminjaman
        </button>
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
                        onClick={() => handleMenuAction("detail", t.kode)}
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        type="button"
                        className={s.iconBtn}
                        aria-label={`Ubah ${t.kode}`}
                        onClick={() => handleMenuAction("ubah", t.kode)}
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        type="button"
                        className={`${s.iconBtn} ${s.danger}`}
                        aria-label={`Hapus ${t.kode}`}
                        onClick={() => handleMenuAction("hapus", t.kode)}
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
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>

          <b className={s.pageOf}>Page {current} of {pages}</b>

          <div className={s.pager}>
            <button type="button" disabled={current === 1} onClick={() => setPage(1)} aria-label="Halaman pertama"><ChevronsLeft size={16} /></button>
            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Sebelumnya"><ChevronLeft size={16} /></button>
            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Berikutnya"><ChevronRight size={16} /></button>
            <button type="button" disabled={current === pages} onClick={() => setPage(pages)} aria-label="Halaman terakhir"><ChevronsRight size={16} /></button>
          </div>
        </div>
      </div>

      {/* Modal tambah peminjaman */}
      <dialog ref={dialogRef} className={s.dialog}>
        <form ref={formRef} onSubmit={handleAdd}>
          <h2>Buat peminjaman</h2>
          <p>Masukkan informasi peminjaman aset.</p>

          <label>
            Nama aset
            <input
              name="aset"
              placeholder="Contoh: Laptop Dell"
              required
              maxLength={60}
            />
          </label>

          <label>
            Nama peminjam
            <input
              name="peminjam"
              placeholder="Masukkan nama peminjam"
              required
              maxLength={60}
            />
          </label>

          <label>
            Tanggal pinjam
            <input
              name="tanggalPinjam"
              type="date"
              required
            />
          </label>

          <label>
            Tanggal jatuh tempo
            <input
              name="jatuhTempo"
              type="date"
              required
              min={
                (formRef.current?.elements.namedItem(
                  "tanggalPinjam"
                ) as HTMLInputElement | null)?.value || undefined
              }
            />
          </label>

          <div className={s.dlgActions}>
            <button
              type="button"
              className={`${s.btn} ${s.ghost}`}
              onClick={() => dialogRef.current?.close()}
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