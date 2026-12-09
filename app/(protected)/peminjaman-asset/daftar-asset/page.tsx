"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Box, Clock, Users, Search, Plus } from "lucide-react";
import { CATEGORIES, STATUS_LABEL, buildInitialTools } from "./data";
import type { Asset } from "./data";
import s from "./daftar-asset.module.css";

const PAGE_SIZE = 6;

function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const nums = Array.from(new Set([1, pages, page - 1, page, page + 1]))
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  nums.forEach((n) => {
    if (n - prev > 1) out.push("…");
    out.push(n);
    prev = n;
  });
  return out;
}

export default function DaftarAssetPage() {
  // TODO backend: ganti dengan fetch dari API (useEffect + setTools)
  const [tools, setTools] = useState<Asset[]>(buildInitialTools);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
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
    return tools.filter(
      (t) =>
        (!category || t.kategori === category) &&
        (!q || t.nama.toLowerCase().includes(q) || t.kode.toLowerCase().includes(q))
    );
  }, [tools, query, category]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    const close = () => setOpenMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  const handleMenuAction = (act: "detail" | "ubah" | "hapus", kode: string) => {
    setOpenMenu(null);
    if (act === "hapus") {
      // TODO backend: DELETE /api/asset/:kode
      setTools((prev) => prev.filter((t) => t.kode !== kode));
      setToast("Asset dihapus");
    } else {
      // TODO: arahkan ke halaman detail / form ubah
      setToast(act === "detail" ? "Detail asset belum tersedia" : "Ubah asset belum tersedia");
    }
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

  return (
    <div className={s.page}>
      <section className={s.stats} aria-label="Ringkasan asset">
        <StatCard icon={<Box size={16} />} title="Aset terdaftar" sub="Seluruh inventaris" value={stats.total} />
        <StatCard icon={<Clock size={16} />} title="Asset tersedia" sub="Siap dipinjam" value={stats.tersedia} />
        <StatCard icon={<Users size={16} />} title="Asset dipinjam" sub="Sedang digunakan" value={stats.dipinjam} />
      </section>

      <section className={s.card}>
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

        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Nama asset</th><th>Kategori</th><th>Jumlah</th><th>Status</th>
                <th><span className={s.srOnly}>Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={5} className={s.empty}>Tidak ada asset yang cocok. Ubah kata kunci atau kategori.</td></tr>
              )}
              {rows.map((t) => (
                <tr key={t.kode}>
                  <td>
                    <div className={s.tool}>
                      <div className={s.ic}><Box size={16} /></div>
                      <div><b>{t.nama}</b><small>{t.kode}</small></div>
                    </div>
                  </td>
                  <td>{t.kategori}</td>
                  <td>{t.jumlah} unit</td>
                  <td><span className={`${s.badge} ${s[t.status]}`}>{STATUS_LABEL[t.status]}</span></td>
                  <td className={s.rowActions}>
                    <button
                      className={s.more}
                      aria-label={`Aksi untuk ${t.nama}`}
                      aria-haspopup="menu"
                      onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === t.kode ? null : t.kode); }}
                    >
                      •••
                    </button>
                    {openMenu === t.kode && (
                      <div className={s.menu} role="menu" onClick={(e) => e.stopPropagation()}>
                        <button role="menuitem" onClick={() => handleMenuAction("detail", t.kode)}>Lihat detail</button>
                        <button role="menuitem" onClick={() => handleMenuAction("ubah", t.kode)}>Ubah</button>
                        <button role="menuitem" className={s.danger} onClick={() => handleMenuAction("hapus", t.kode)}>Hapus</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={s.foot}>
          <span>
            {filtered.length
              ? `Menampilkan ${start + 1}–${start + rows.length} dari ${filtered.length} asset`
              : "Menampilkan 0 asset"}
          </span>
          <div className={s.pager}>
            <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Sebelumnya">‹</button>
            {pageList(current, pages).map((n, i) =>
              n === "…" ? (
                <button key={`gap${i}`} disabled>…</button>
              ) : (
                <button
                  key={n}
                  className={n === current ? s.on : ""}
                  aria-current={n === current ? "page" : undefined}
                  onClick={() => setPage(n)}
                >
                  {n}
                </button>
              )
            )}
            <button disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Berikutnya">›</button>
          </div>
        </div>
      </section>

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