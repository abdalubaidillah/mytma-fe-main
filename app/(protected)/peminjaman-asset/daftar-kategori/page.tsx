
"use client";
/* eslint-disable react-hooks/static-components */

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Tags, Search, Plus, Package, Eye, Pencil, Trash2,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  AlertTriangle, Save,
} from "lucide-react";

import {
  type Category,
} from "./data";
import { peminjamanApi } from "@/lib/peminjaman-api";

import s from "./daftar-kategori.module.css";

type SortKey = "nama" | "deskripsi" | "jumlahAsset";

type PendingSaveData = {
  nama: string;
  deskripsi: string;
};

const PAGE_SIZES = [5, 10, 20, 50];

export default function DaftarKategoriPage() {
  const [categories, setCategories] = useState<Category[]>(
    []
  );

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [toast, setToast] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [pendingDeleteCategory, setPendingDeleteCategory] = useState<Category | null>(null);
  const [pendingSaveData, setPendingSaveData] = useState<PendingSaveData | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const saveDialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    peminjamanApi.categories.list()
      .then(setCategories)
      .catch((error) => setToast(error.message));
  }, []);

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

  // Fitur pencarian + pengurutan kategori
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = categories.filter(
      (category) =>
        category.nama.toLowerCase().includes(q) ||
        category.deskripsi.toLowerCase().includes(q)
    );

    if (!sort) return list;

    const dir = sort.dir === "asc" ? 1 : -1;

    return [...list].sort((a, b) => {
      if (sort.key === "jumlahAsset") {
        return (a.jumlahAsset - b.jumlahAsset) * dir;
      }

      return String(a[sort.key]).localeCompare(String(b[sort.key]), "id") * dir;
    });
  }, [categories, query, sort]);

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  // Notifikasi
  useEffect(() => {
    if (!toast) return;

    const id = setTimeout(() => setToast(""), 2000);

    return () => clearTimeout(id);
  }, [toast]);

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev?.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  };

  // Tambah / ubah kategori
  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);

    const nama = String(data.get("nama") ?? "").trim();
    const deskripsi = String(data.get("deskripsi") ?? "").trim();

    if (!nama) return;

    // Jika sedang mengubah kategori, tampilkan konfirmasi
    if (editingCategory) {
      setPendingSaveData({ nama, deskripsi });
      saveDialogRef.current?.showModal();
      return;
    }

    // Jika menambahkan kategori baru, langsung simpan
    try {
      const baru = await peminjamanApi.categories.create({ nama, deskripsi });
      setCategories((prev) => [baru, ...prev]);
      setToast("Kategori berhasil ditambahkan");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menambah kategori");
      return;
    }

    setPage(1);
    setQuery("");
    form.reset();
    dialogRef.current?.close();
  };

  // Konfirmasi menyimpan perubahan kategori
  const confirmSave = async () => {
    if (!editingCategory || !pendingSaveData) return;
    try {
      const updated = await peminjamanApi.categories.update(
        editingCategory.id,
        pendingSaveData
      );
      setCategories((prev) =>
        prev.map((category) =>
          category.id === editingCategory.id ? updated : category
        )
      );
      setToast("Kategori berhasil diubah");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal mengubah kategori");
      return;
    }

    setPendingSaveData(null);
    setEditingCategory(null);

    saveDialogRef.current?.close();
    dialogRef.current?.close();
    formRef.current?.reset();
  };

  // Membatalkan penyimpanan perubahan
  const cancelSave = () => {
    saveDialogRef.current?.close();
    setPendingSaveData(null);
  };

  // Aksi kategori
  const handleMenuAction = (
    action: "detail" | "ubah" | "hapus",
    id: number
  ) => {
    const category = categories.find((item) => item.id === id);
    if (!category) return;

    if (action === "detail") {
      setSelectedCategory(category);
      detailDialogRef.current?.showModal();
      return;
    }

    if (action === "ubah") {
      setEditingCategory(category);
      formRef.current?.reset();
      dialogRef.current?.showModal();
      return;
    }

    if (action === "hapus") {
      setPendingDeleteCategory(category);
      deleteDialogRef.current?.showModal();
      return;
    }
  };

  // Konfirmasi hapus kategori
  const confirmDelete = async () => {
    if (!pendingDeleteCategory) return;
    try {
      await peminjamanApi.categories.delete(pendingDeleteCategory.id);
      setCategories((prev) =>
        prev.filter((c) => c.id !== pendingDeleteCategory.id)
      );
      setToast("Kategori berhasil dihapus");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menghapus kategori");
      return;
    }
    setPendingDeleteCategory(null);
    deleteDialogRef.current?.close();
  };

  // Membatalkan penghapusan
  const cancelDelete = () => {
    deleteDialogRef.current?.close();
    setPendingDeleteCategory(null);
  };

  // Ikon sorting
  const sortIcon = (key: SortKey) => {
    if (sort?.key !== key) return <ChevronsUpDown size={16} />;

    return sort.dir === "asc"
      ? <ChevronUp size={16} />
      : <ChevronDown size={16} />;
  };

  const SortHead = ({ k, label }: { k: SortKey; label: string }) => (
    <th aria-sort={sort?.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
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

  const showingFrom = filtered.length ? start + 1 : 0;
  const showingTo = start + rows.length;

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

      {/* Toolbar */}
      <div className={s.toolbar}>
        <label className={`${s.field} ${s.search}`}>
          <Search size={16} />

          <input
            type="search"
            placeholder="Cari kategori..."
            aria-label="Cari kategori"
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
            setEditingCategory(null);
            formRef.current?.reset();
            dialogRef.current?.showModal();
          }}
        >
          <Plus size={16} />
          Tambah kategori
        </button>
      </div>

      {/* Tabel Kategori */}
      <div className={s.tableCard}>
        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <SortHead k="nama" label="Nama Kategori" />
                <SortHead k="deskripsi" label="Deskripsi" />
                <SortHead k="jumlahAsset" label="Jumlah Asset" />
                <th className={s.actionHeader}>Aksi</th>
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
                  <td className={s.nameCell}>{category.nama}</td>

                  <td>{category.deskripsi || "-"}</td>

                  <td>{category.jumlahAsset} unit</td>

                  <td>
                    <div className={s.rowActions}>
                      <button
                        className={`${s.actionButton} ${s.detailAction}`}
                        type="button"
                        aria-label={`Lihat detail kategori ${category.nama}`}
                        title="Lihat detail"
                        onClick={() => handleMenuAction("detail", category.id)}
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        className={`${s.actionButton} ${s.editAction}`}
                        type="button"
                        aria-label={`Ubah kategori ${category.nama}`}
                        title="Ubah"
                        onClick={() => handleMenuAction("ubah", category.id)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className={`${s.actionButton} ${s.dangerAction}`}
                        type="button"
                        aria-label={`Hapus kategori ${category.nama}`}
                        title="Hapus"
                        onClick={() => handleMenuAction("hapus", category.id)}
                      >
                        <Trash2 size={16} />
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

          <b className={s.pageOf}>Page {current} of {pages}</b>

          <div className={s.pager}>
            <button type="button" disabled={current === 1} onClick={() => setPage(1)} aria-label="Halaman pertama">
              <ChevronsLeft size={16} />
            </button>

            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Sebelumnya">
              <ChevronLeft size={16} />
            </button>

            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Berikutnya">
              <ChevronRight size={16} />
            </button>

            <button type="button" disabled={current === pages} onClick={() => setPage(pages)} aria-label="Halaman terakhir">
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Tambah / Ubah Kategori */}
      <dialog ref={dialogRef} className={s.dialog}>
        <form
          key={editingCategory?.id ?? "new"}
          ref={formRef}
          onSubmit={handleSave}
        >
          <h2>{editingCategory ? "Ubah kategori" : "Tambah kategori"}</h2>

          <label>
            Nama kategori

            <input
              name="nama"
              type="text"
              placeholder="Contoh: Elektronik"
              maxLength={60}
              defaultValue={editingCategory?.nama ?? ""}
              required
            />
          </label>

          <label>
            Deskripsi

            <textarea
              name="deskripsi"
              placeholder="Masukkan deskripsi kategori"
              rows={3}
              defaultValue={editingCategory?.deskripsi ?? ""}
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
              {editingCategory ? "Simpan perubahan" : "Simpan kategori"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal Detail Kategori */}
      <dialog
        ref={detailDialogRef}
        className={s.dialog}
        aria-labelledby="category-detail-title"
      >
        <form method="dialog">
          <h2 id="category-detail-title">Detail kategori</h2>

          {selectedCategory && (
            <div className={s.dialogDetails}>
              <p><b>Nama kategori</b>{selectedCategory.nama}</p>
              <p><b>Deskripsi</b>{selectedCategory.deskripsi || "-"}</p>
              <p><b>Jumlah aset</b>{selectedCategory.jumlahAsset} unit</p>
            </div>
          )}

          <div className={s.dlgActions}>
            <button type="submit" className={s.btn}>Tutup</button>
          </div>
        </form>
      </dialog>

      {/* Modal Konfirmasi Hapus */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-category-title"
        style={{
          width: "min(420px, calc(100% - 32px))",
          maxWidth: "420px",
          padding: 0,
          border: "1px solid #353535",
          borderRadius: "16px",
          background: "#181818",
          color: "#ffffff",
          margin: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ padding: "26px" }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "18px",
          }}>
            <div style={{
              width: "42px",
              height: "42px",
              minWidth: "42px",
              borderRadius: "12px",
              background: "rgba(220, 65, 65, 0.13)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#e05252",
            }}>
              <AlertTriangle size={21} />
            </div>

            <h2 id="delete-category-title" style={{
              margin: 0,
              fontSize: "19px",
              fontWeight: 650,
              color: "#ffffff",
            }}>
              Konfirmasi Hapus
            </h2>
          </div>

          <p style={{
            fontSize: "14px",
            lineHeight: 1.7,
            color: "#b8b8b8",
            margin: "0 0 26px",
          }}>
            Apakah Anda yakin ingin menghapus kategori{" "}
            <strong style={{ color: "#ffffff", fontWeight: 600 }}>
              {pendingDeleteCategory?.nama}
            </strong>
            ?
          </p>

          <div style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "10px",
          }}>
            <button
              type="button"
              onClick={cancelDelete}
              style={{
                padding: "10px 20px",
                borderRadius: "9px",
                border: "1px solid #414141",
                background: "#242424",
                color: "#eeeeee",
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Batal
            </button>

            <button
              type="button"
              onClick={confirmDelete}
              style={{
                padding: "10px 20px",
                borderRadius: "9px",
                border: "1px solid #d84b4b",
                background: "#d84b4b",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Ya, Hapus
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal Konfirmasi Simpan Perubahan */}
      <dialog
        ref={saveDialogRef}
        aria-labelledby="save-category-title"
        style={{
          width: "min(420px, calc(100% - 32px))",
          maxWidth: "420px",
          padding: 0,
          border: "1px solid #353535",
          borderRadius: "16px",
          background: "#181818",
          color: "#ffffff",
          margin: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ padding: "26px" }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "18px",
          }}>
            <div style={{
              width: "42px",
              height: "42px",
              minWidth: "42px",
              borderRadius: "12px",
              background: "rgba(220, 65, 65, 0.13)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#e05252",
            }}>
              <Save size={21} />
            </div>

            <h2 id="save-category-title" style={{
              margin: 0,
              fontSize: "19px",
              fontWeight: 650,
              color: "#ffffff",
            }}>
              Konfirmasi Simpan
            </h2>
          </div>

          <p style={{
            fontSize: "14px",
            lineHeight: 1.7,
            color: "#b8b8b8",
            margin: "0 0 26px",
          }}>
            Apakah Anda yakin ingin menyimpan perubahan?
          </p>

          <div style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "10px",
          }}>
            <button
              type="button"
              onClick={cancelSave}
              style={{
                padding: "10px 20px",
                borderRadius: "9px",
                border: "1px solid #414141",
                background: "#242424",
                color: "#eeeeee",
                fontSize: "14px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Batal
            </button>

            <button
              type="button"
              onClick={confirmSave}
              style={{
                padding: "10px 20px",
                borderRadius: "9px",
                border: "1px solid #d84b4b",
                background: "#d84b4b",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Ya, Simpan
            </button>
          </div>
        </div>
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
