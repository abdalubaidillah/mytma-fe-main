"use client";
/* eslint-disable react-hooks/static-components, @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Box, Clock, Users, Search, Plus, Eye, Pencil, Trash2,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  AlertTriangle, Save, ScanLine, Download,
} from "lucide-react";

import { CATEGORIES, STATUS_LABEL } from "./data";
import type { Asset } from "./data";
import { peminjamanApi } from "@/lib/peminjaman-api";
import s from "./daftar-asset.module.css";

type SortKey = "nama" | "kategori" | "jumlah" | "status";

type PendingSaveData = {
  kode: string;
  nama: string;
  kategori: string;
  jumlah: number;
  gambar: string;
};

const PAGE_SIZES = [5, 10, 20, 50];

export default function AssetPage() {
  const [tools, setTools] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<string[]>(
    CATEGORIES
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [toast, setToast] = useState("");

  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [pendingDeleteAsset, setPendingDeleteAsset] = useState<Asset | null>(null);
  const [pendingSaveData, setPendingSaveData] = useState<PendingSaveData | null>(null);
  const [detailAsset, setDetailAsset] = useState<Asset | null>(null);
  const [gambar, setGambar] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const saveDialogRef = useRef<HTMLDialogElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const qrWrapRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      peminjamanApi.assets.list(),
      peminjamanApi.categories.list(),
    ])
      .then(([assetData, categoryData]) => {
        setTools(assetData);
        setCategories(categoryData.map((item) => item.nama));
      })
      .catch((error) => setToast(error.message));
  }, []);

  // Statistik asset
  const stats = useMemo(
    () => ({
      total: tools.length,
      tersedia: tools.filter((t) => t.status === "tersedia").length,
      dipinjam: tools.filter((t) => t.status === "dipinjam").length,
    }),
    [tools]
  );

  // Pencarian, filter, dan sorting
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = tools.filter(
      (t) =>
        (!category || t.kategori === category) &&
        (!q ||
          t.nama.toLowerCase().includes(q) ||
          t.kode.toLowerCase().includes(q))
    );

    if (!sort) return list;

    const dir = sort.dir === "asc" ? 1 : -1;

    return [...list].sort((a, b) => {
      if (sort.key === "jumlah") {
        return (a.jumlah - b.jumlah) * dir;
      }

      return String(a[sort.key]).localeCompare(String(b[sort.key]), "id") * dir;
    });
  }, [tools, query, category, sort]);

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  // Shortcut pencarian Ctrl + K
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

  // Notifikasi
  useEffect(() => {
    if (!toast) return;

    const id = setTimeout(() => setToast(""), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  // Sorting
  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev?.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  };

  // Memperkecil gambar sebelum disimpan
  const handleGambar = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;

    try {
      const bitmap = await createImageBitmap(file);
      const skala = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * skala);
      canvas.height = Math.round(bitmap.height * skala);

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      setGambar(canvas.toDataURL("image/jpeg", 0.8));
    } catch {
      setToast("File gambar tidak bisa dibaca");
    }

    input.value = "";
  };

  // Melihat detail asset beserta barcode
  const handleDetail = (kode: string) => {
    const asset = tools.find((t) => t.kode === kode);
    if (!asset) return;

    setDetailAsset(asset);
    detailDialogRef.current?.showModal();
  };

  // Mengunduh barcode sebagai gambar PNG
  const downloadBarcode = () => {
    const svgEl = qrWrapRef.current?.querySelector("svg");
    if (!svgEl || !detailAsset) return;

    const xml = new XMLSerializer().serializeToString(svgEl);
    const img = new Image();

    img.onload = () => {
      const qr = 400;
      const pad = 40;
      const canvas = document.createElement("canvas");
      canvas.width = qr + pad * 2;
      canvas.height = qr + pad * 2 + 90;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, pad, pad, qr, qr);

      ctx.fillStyle = "#000000";
      ctx.textAlign = "center";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(detailAsset.nama, canvas.width / 2, qr + pad + 40, qr + pad);
      ctx.font = "24px sans-serif";
      ctx.fillText(detailAsset.kode, canvas.width / 2, qr + pad + 76);

      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `barcode-${detailAsset.kode}.png`;
      link.click();
    };

    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  };

  // Membuka form edit asset
  const handleEdit = (kode: string) => {
    const asset = tools.find((t) => t.kode === kode);
    if (!asset) return;

    setEditingAsset(asset);
    setGambar(asset.gambar ?? "");
    dialogRef.current?.showModal();
  };

  // Membuka modal konfirmasi hapus
  const handleDelete = (kode: string) => {
    const asset = tools.find((t) => t.kode === kode);
    if (!asset) return;

    setPendingDeleteAsset(asset);
    deleteDialogRef.current?.showModal();
  };

  // Konfirmasi hapus asset
  const confirmDelete = async () => {
    if (!pendingDeleteAsset) return;
    try {
      await peminjamanApi.assets.delete(pendingDeleteAsset.kode);
      setTools((prev) =>
        prev.filter((t) => t.kode !== pendingDeleteAsset.kode)
      );
      setToast("Asset berhasil dihapus");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menghapus asset");
      return;
    }
    setPendingDeleteAsset(null);
    deleteDialogRef.current?.close();
  };

  // Membatalkan penghapusan
  const cancelDelete = () => {
    deleteDialogRef.current?.close();
    setPendingDeleteAsset(null);
  };

  // Tambah / ubah asset
  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const data = new FormData(e.currentTarget);

    const nama = String(data.get("nama") ?? "").trim();
    const kategori = String(data.get("kategori") ?? "");
    const jumlah = Number(data.get("jumlah"));

    if (!nama || !kategori || !Number.isFinite(jumlah) || jumlah < 1) {
      return;
    }

    // Jika sedang edit, tampilkan konfirmasi
    if (editingAsset) {
      setPendingSaveData({
        kode: editingAsset.kode,
        nama,
        kategori,
        jumlah,
        gambar,
      });

      saveDialogRef.current?.showModal();
      return;
    }

    // Jika tambah asset baru, langsung simpan
    try {
      const baru = await peminjamanApi.assets.create({
        nama,
        kategori,
        jumlah,
        status: "tersedia",
        gambar,
      });
      setTools((prev) => [baru, ...prev]);
      setToast("Asset berhasil ditambahkan");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal menambah asset");
      return;
    }

    setPage(1);
    setQuery("");
    setCategory("");
    setGambar("");
    formRef.current?.reset();
    dialogRef.current?.close();
  };

  // Konfirmasi simpan perubahan
  const confirmSave = async () => {
    if (!pendingSaveData) return;
    try {
      const updated = await peminjamanApi.assets.update(
        pendingSaveData.kode,
        pendingSaveData
      );
      setTools((prev) =>
        prev.map((asset) =>
          asset.kode === pendingSaveData.kode ? updated : asset
        )
      );
      setToast("Asset berhasil diubah");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Gagal mengubah asset");
      return;
    }

    setPendingSaveData(null);
    setEditingAsset(null);

    saveDialogRef.current?.close();
    dialogRef.current?.close();
    formRef.current?.reset();
  };

  // Membatalkan penyimpanan
  const cancelSave = () => {
    saveDialogRef.current?.close();
    setPendingSaveData(null);
  };

  // Membuka form tambah asset
  const openAddDialog = () => {
    setEditingAsset(null);
    setGambar("");
    formRef.current?.reset();
    dialogRef.current?.showModal();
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
      <section className={s.stats} aria-label="Ringkasan asset">
        <StatCard
          icon={<Box size={16} />}
          title="Aset terdaftar"
          sub="Seluruh inventaris"
          value={stats.total}
        />

        <StatCard
          icon={<Clock size={16} />}
          title="Asset tersedia"
          sub="Siap dipinjam"
          value={stats.tersedia}
        />

        <StatCard
          icon={<Users size={16} />}
          title="Asset dipinjam"
          sub="Sedang digunakan"
          value={stats.dipinjam}
        />
      </section>

      {/* Toolbar */}
      <div className={s.toolbar}>
        <label className={`${s.field} ${s.search}`}>
          <Search size={16} />

          <input
            ref={searchRef}
            type="search"
            placeholder="Cari asset atau kode..."
            aria-label="Cari asset atau kode"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>

        <label className={s.field}>
          <select
            aria-label="Filter kategori"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>

        <Link href="/peminjaman-asset/scan" className={`${s.btn} ${s.ghost}`}>
          <ScanLine size={16} />
          Scan
        </Link>

        <button
          className={s.btn}
          type="button"
          onClick={openAddDialog}
        >
          <Plus size={16} />
          Tambah asset
        </button>
      </div>

      {/* Tabel Asset */}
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
                <tr>
                  <td colSpan={5} className={s.empty}>
                    Tidak ada asset yang cocok. Ubah kata kunci atau kategori.
                  </td>
                </tr>
              )}

              {rows.map((t) => (
                <tr key={t.kode}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {t.gambar && (
                        <img
                          src={t.gambar}
                          alt={t.nama}
                          width={40}
                          height={40}
                          style={{ objectFit: "cover", borderRadius: "8px" }}
                        />
                      )}
                      <div className={s.nameCell}>
                        <b>{t.nama}</b>
                        <small>{t.kode}</small>
                      </div>
                    </div>
                  </td>

                  <td>{t.kategori}</td>

                  <td>{t.jumlah} unit</td>

                  <td>
                    <span className={`${s.badge} ${s[t.status]}`}>
                      {STATUS_LABEL[t.status]}
                    </span>
                  </td>

                  <td>
                    <div className={s.actions}>
                      <button
                        type="button"
                        className={s.iconBtn}
                        aria-label={`Lihat ${t.nama}`}
                        title="Lihat detail & barcode"
                        onClick={() => handleDetail(t.kode)}
                      >
                        <Eye size={18} />
                      </button>

                      <button
                        type="button"
                        className={s.iconBtn}
                        aria-label={`Ubah ${t.nama}`}
                        title="Ubah"
                        onClick={() => handleEdit(t.kode)}
                      >
                        <Pencil size={18} />
                      </button>

                      <button
                        type="button"
                        className={`${s.iconBtn} ${s.danger}`}
                        aria-label={`Hapus ${t.nama}`}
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

      {/* Modal Tambah / Ubah Asset */}
      <dialog
        ref={dialogRef}
        className={s.dialog}
      >
        <form
          key={editingAsset?.kode ?? "new"}
          ref={formRef}
          onSubmit={handleSave}
        >
          <h2>{editingAsset ? "Ubah asset" : "Tambah asset"}</h2>

          <label>
            Nama asset
            <input
              name="nama"
              type="text"
              placeholder="Masukkan nama asset"
              maxLength={60}
              defaultValue={editingAsset?.nama ?? ""}
              required
            />
          </label>

          <label>
            Kategori
            <select
              name="kategori"
              defaultValue={editingAsset?.kategori ?? categories[0] ?? ""}
              required
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label>
            Jumlah
            <input
              name="jumlah"
              type="number"
              min={1}
              defaultValue={editingAsset?.jumlah ?? 1}
              required
            />
          </label>

          <label>
            Gambar asset
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleGambar(e.target)}
            />
          </label>

          {gambar && (
            <img
              src={gambar}
              alt="Preview asset"
              style={{ width: "100%", maxHeight: "160px", objectFit: "contain" }}
            />
          )}

          <div className={s.dlgActions}>
            <button
              type="button"
              className={`${s.btn} ${s.ghost}`}
              onClick={() => {
                dialogRef.current?.close();
                setEditingAsset(null);
                setGambar("");
              }}
            >
              Batal
            </button>

            <button type="submit" className={s.btn}>
              {editingAsset ? "Simpan perubahan" : "Simpan asset"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal Detail Asset + Barcode */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby="detail-asset-title"
        style={{
          width: "min(400px, calc(100% - 32px))",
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
          <h2
            id="detail-asset-title"
            style={{ margin: "0 0 18px", fontSize: "19px", fontWeight: 650 }}
          >
            Detail Asset
          </h2>

          {detailAsset?.gambar && (
            <img
              src={detailAsset.gambar}
              alt={detailAsset.nama}
              style={{
                width: "100%",
                maxHeight: "200px",
                objectFit: "contain",
                marginBottom: "18px",
              }}
            />
          )}

          {detailAsset && (
            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "90px 1fr",
                gap: "10px 12px",
                margin: "0 0 22px",
                fontSize: "14px",
              }}
            >
              <dt style={{ color: "#b8b8b8" }}>Nama</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{detailAsset.nama}</dd>
              <dt style={{ color: "#b8b8b8" }}>Kode</dt>
              <dd style={{ margin: 0 }}>{detailAsset.kode}</dd>
              <dt style={{ color: "#b8b8b8" }}>Kategori</dt>
              <dd style={{ margin: 0 }}>{detailAsset.kategori}</dd>
              <dt style={{ color: "#b8b8b8" }}>Jumlah</dt>
              <dd style={{ margin: 0 }}>{detailAsset.jumlah} unit</dd>
              <dt style={{ color: "#b8b8b8" }}>Status</dt>
              <dd style={{ margin: 0 }}>
                <span className={`${s.badge} ${s[detailAsset.status]}`}>
                  {STATUS_LABEL[detailAsset.status]}
                </span>
              </dd>
            </dl>
          )}

          {/* QR disembunyikan, tetap dipakai untuk unduh barcode */}
          <div ref={qrWrapRef} style={{ display: "none" }}>
            {detailAsset && <QRCodeSVG value={detailAsset.kode} size={180} />}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
            <button
              type="button"
              onClick={() => detailDialogRef.current?.close()}
              style={{
                padding: "10px 20px",
                borderRadius: "9px",
                border: "1px solid #414141",
                background: "#242424",
                color: "#eeeeee",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={downloadBarcode}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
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
              <Download size={16} />
              Unduh barcode
            </button>
          </div>
        </div>
      </dialog>

      {/* Modal Konfirmasi Hapus */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-asset-title"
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

            <h2 id="delete-asset-title" style={{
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
            Apakah Anda yakin ingin menghapus asset{" "}
            <strong style={{ color: "#ffffff", fontWeight: 600 }}>
              {pendingDeleteAsset?.nama}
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
        aria-labelledby="save-asset-title"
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

            <h2 id="save-asset-title" style={{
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
