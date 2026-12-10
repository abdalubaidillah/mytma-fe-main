"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Box, Clock, Users, Search, Plus, Eye, Pencil, Trash2,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from "lucide-react";
import { CATEGORIES, STATUS_LABEL, buildInitialTools } from "./data";
import type { Asset } from "./data";
import s from "./daftar-asset.module.css";

type SortKey = "nama" | "kategori" | "jumlah" | "status";

const PAGE_SIZES = [5, 10, 20, 50];

export default function DaftarAssetPage() {
  // TODO backend: ganti dengan fetch dari API (useEffect + setTools)
  const [tools, setTools] = useState<Asset[]>(buildInitialTools);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [toast, setToast] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(
    () => ({
      total: tools.length,
      tersedia: tools.filter((t) => t.status === "tersedia").length,
      dipinjam: tools.filter((t) => t.status === "dipinjam").length,
    }),
    [tools]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tools.filter(
      (t) =>
        (!category || t.kategori === category) &&
        (!q || t.nama.toLowerCase().includes(q) || t.kode.toLowerCase().includes(q))
    );
    if (!sort) return list;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sort.key === "jumlah") return (a.jumlah - b.jumlah) * dir;
      return String(a[sort.key]).localeCompare(String(b[sort.key]), "id") * dir;
    });
  }, [tools, query, category, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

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

  const handleDetail = (kode: string) => {
    // TODO: arahkan ke halaman detail
    void kode;
    setToast("Detail asset belum tersedia");
  };
  const handleEdit = (kode: string) => {
    // TODO: arahkan ke halaman / form ubah
    void kode;
    setToast("Ubah asset belum tersedia");
  };
  const handleDelete = (kode: string) => {
    // TODO backend: DELETE /api/asset/:kode
    setTools((prev) => prev.filter((t) => t.kode !== kode));
    setToast("Asset dihapus");
  };

  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    const d = new FormData(e.currentTarget);
    // TODO backend: POST /api/asset
    setTools((prev) => {
      const max = Math.max(0, ...prev.map((t) => Number(t.kode.replace(/\D/g, ""))));
      const baru: Asset = {
        nama: String(d.get("nama") ?? "").trim(),
        kode: "AST-" + String(max + 1).padStart(3, "0"),
        kategori: String(d.get("kategori") ?? ""),
        jumlah: Number(d.get("jumlah")),
        status: "tersedia",
      };
      return [baru, ...prev];
    });
    setPage(1);
    setToast("Asset ditambahkan");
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
      <section className={s.stats} aria-label="Ringkasan asset">
        <StatCard icon={<Box size={16} />} title="Aset terdaftar" sub="Seluruh inventaris" value={stats.total} />
        <StatCard icon={<Clock size={16} />} title="Asset tersedia" sub="Siap dipinjam" value={stats.tersedia} />
        <StatCard icon={<Users size={16} />} title="Asset dipinjam" sub="Sedang digunakan" value={stats.dipinjam} />
      </section>

      <div className={s.toolbar}>
        <label className={`${s.field} ${s.search}`}>
          <Search size={16} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Cari asset atau kode..."
            aria-label="Cari asset atau kode"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          />
        </label>
        <label className={s.field}>
          <select
            aria-label="Filter kategori"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          >
            <option value="">Semua kategori</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button
          className={s.btn}
          type="button"
          onClick={() => { formRef.current?.reset(); dialogRef.current?.showModal(); }}
        >
          <Plus size={16} />Tambah asset
        </button>
      </div>

      <div className={s.tableCard}>
        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <SortHead k="nama" label="Nama Asset" />
                <SortHead k="kategori" label="Kategori" />
                <SortHead k="jumlah" label="Jumlah" />
                <SortHead k="status" label="Status" />
                <th className={s.aksiHead}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={5} className={s.empty}>Tidak ada asset yang cocok. Ubah kata kunci atau kategori.</td></tr>
              )}
              {rows.map((t) => (
                <tr key={t.kode}>
                  <td>
                    <div className={s.nameCell}>
                      <b>{t.nama}</b>
                      <small>{t.kode}</small>
                    </div>
                  </td>
                  <td>{t.kategori}</td>
                  <td>{t.jumlah} unit</td>
                  <td><span className={`${s.badge} ${s[t.status]}`}>{STATUS_LABEL[t.status]}</span></td>
                  <td>
                    <div className={s.actions}>
                      <button type="button" className={s.iconBtn} aria-label={`Lihat ${t.nama}`} onClick={() => handleDetail(t.kode)}>
                        <Eye size={18} />
                      </button>
                      <button type="button" className={s.iconBtn} aria-label={`Ubah ${t.nama}`} onClick={() => handleEdit(t.kode)}>
                        <Pencil size={18} />
                      </button>
                      <button type="button" className={`${s.iconBtn} ${s.danger}`} aria-label={`Hapus ${t.nama}`} onClick={() => handleDelete(t.kode)}>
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

      <dialog ref={dialogRef} className={s.dialog}>
        <form ref={formRef} method="dialog" onSubmit={handleAdd}>
          <h2>Tambah asset</h2>
          <label>Nama asset<input name="nama" required maxLength={60} /></label>
          <label>
            Kategori
            <select name="kategori" required>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Jumlah<input name="jumlah" type="number" min={1} defaultValue={1} required /></label>
          <div className={s.dlgActions}>
            <button type="button" className={`${s.btn} ${s.ghost}`} onClick={() => dialogRef.current?.close()}>Batal</button>
            <button type="submit" className={s.btn}>Simpan asset</button>
          </div>
        </form>
      </dialog>

      <div className={`${s.toast} ${toast ? s.show : ""}`} role="status">{toast}</div>
    </div>
  );
}

function StatCard({ icon, title, sub, value }: { icon: ReactNode; title: string; sub: string; value: number }) {
  return (
    <div className={s.stat}>
      <div className={s.ic}>{icon}</div>
      <div><b>{title}</b><small>{sub}</small></div>
      <span className={s.n}>{value}</span>
    </div>
  );
}