
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Tags, Search, Plus, Package } from "lucide-react";

import {
  buildInitialCategories,
  type Category,
} from "./data";

import s from "./daftar-kategori.module.css";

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

export default function DaftarKategoriPage() {
  const [categories, setCategories] = useState<Category[]>(
    buildInitialCategories
  );

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [toast, setToast] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Menghitung statistik kategori
  const stats = useMemo(
    () => ({
      total: categories.length,
      totalAsset: categories.reduce(
        (total, category) => total + category.jumlahAsset,
        0
      ),
    }),
    [categories]
  );

  // Fitur pencarian kategori
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return categories.filter(
      (category) =>
        category.nama.toLowerCase().includes(q) ||
        category.deskripsi.toLowerCase().includes(q)
    );
  }, [categories, query]);

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;

  const rows = filtered.slice(start, start + PAGE_SIZE);

  // Menutup menu ketika klik di luar
  useEffect(() => {
    const close = () => setOpenMenu(null);

    document.addEventListener("click", close);

    return () => {
      document.removeEventListener("click", close);
    };
  }, []);

  // Notifikasi
  useEffect(() => {
    if (!toast) return;

    const id = setTimeout(() => setToast(""), 2000);

    return () => clearTimeout(id);
  }, [toast]);

  // Tambah kategori
  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);

    const nama = String(data.get("nama") ?? "").trim();
    const deskripsi = String(data.get("deskripsi") ?? "").trim();

    if (!nama) return;

    const baru: Category = {
      id: Math.max(0, ...categories.map((c) => c.id)) + 1,
      nama,
      deskripsi,
      jumlahAsset: 0,
    };

    setCategories((prev) => [baru, ...prev]);

    setPage(1);
    setQuery("");
    setToast("Kategori berhasil ditambahkan");

    form.reset();
    dialogRef.current?.close();
  };

  // Aksi kategori
  const handleMenuAction = (
    action: "detail" | "ubah" | "hapus",
    id: number
  ) => {
    setOpenMenu(null);

    if (action === "hapus") {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setToast("Kategori berhasil dihapus");
    } else {
      setToast(
        action === "detail"
          ? "Detail kategori belum tersedia"
          : "Fitur ubah kategori belum tersedia"
      );
    }
  };

  return (
    <div className={s.page}>

      {/* Statistik */}
      <section className={s.stats}>
        <div className={s.stat}>
          <div className={s.ic}>
            <Tags size={18} />
          </div>

          <div>
            <b>Total Kategori</b>
            <small>Seluruh kategori aset</small>
          </div>

          <span className={s.n}>{stats.total}</span>
        </div>

        <div className={s.stat}>
          <div className={s.ic}>
            <Package size={18} />
          </div>

          <div>
            <b>Total Asset</b>
            <small>Asset dalam semua kategori</small>
          </div>

          <span className={s.n}>{stats.totalAsset}</span>
        </div>
      </section>

      {/* Tabel Kategori */}
      <section className={s.card}>

        {/* Toolbar */}
        <div className={s.toolbar}>
          <label className={`${s.field} ${s.search}`}>
            <Search size={16} />

            <input
              type="search"
              placeholder="Cari kategori..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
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
            Tambah kategori
          </button>
        </div>

        {/* Tabel */}
        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Nama kategori</th>
                <th>Deskripsi</th>
                <th>Jumlah asset</th>
                <th>
                  <span className={s.srOnly}>Aksi</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className={s.empty}>
                    Tidak ada kategori yang ditemukan.
                  </td>
                </tr>
              )}

              {rows.map((category) => (
                <tr key={category.id}>
                  <td>
                    <div className={s.category}>
                      <div className={s.ic}>
                        <Tags size={16} />
                      </div>

                      <b>{category.nama}</b>
                    </div>
                  </td>

                  <td>{category.deskripsi || "-"}</td>

                  <td>{category.jumlahAsset} unit</td>

                  <td className={s.rowActions}>
                    <button
                      className={s.more}
                      aria-label={`Aksi ${category.nama}`}
                      onClick={(e) => {
                        e.stopPropagation();

                        setOpenMenu(
                          openMenu === category.id
                            ? null
                            : category.id
                        );
                      }}
                    >
                      •••
                    </button>

                    {openMenu === category.id && (
                      <div
                        className={s.menu}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() =>
                            handleMenuAction("detail", category.id)
                          }
                        >
                          Lihat detail
                        </button>

                        <button
                          onClick={() =>
                            handleMenuAction("ubah", category.id)
                          }
                        >
                          Ubah
                        </button>

                        <button
                          className={s.danger}
                          onClick={() =>
                            handleMenuAction("hapus", category.id)
                          }
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={s.foot}>
          <span>
            {filtered.length
              ? `Menampilkan ${start + 1}–${start + rows.length} dari ${filtered.length} kategori`
              : "Menampilkan 0 kategori"}
          </span>

          <div className={s.pager}>
            <button
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              aria-label="Sebelumnya"
            >
              ‹
            </button>

            {pageList(current, pages).map((number, index) =>
              number === "…" ? (
                <button key={`gap${index}`} disabled>
                  …
                </button>
              ) : (
                <button
                  key={number}
                  className={number === current ? s.on : ""}
                  aria-current={number === current ? "page" : undefined}
                  onClick={() => setPage(number)}
                >
                  {number}
                </button>
              )
            )}

            <button
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
              aria-label="Berikutnya"
            >
              ›
            </button>
          </div>
        </div>

      </section>

      {/* Modal Tambah Kategori */}
      <dialog ref={dialogRef} className={s.dialog}>
        <form ref={formRef} onSubmit={handleAdd}>
          <h2>Tambah kategori</h2>

          <label>
            Nama kategori

            <input
              name="nama"
              type="text"
              placeholder="Contoh: Elektronik"
              maxLength={60}
              required
            />
          </label>

          <label>
            Deskripsi

            <textarea
              name="deskripsi"
              placeholder="Masukkan deskripsi kategori"
              rows={3}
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
              Simpan kategori
            </button>
          </div>
        </form>
      </dialog>

      {/* Toast */}
      <div
        className={`${s.toast} ${toast ? s.show : ""}`}
        role="status"
      >
        {toast}
      </div>

    </div>
  );
}
