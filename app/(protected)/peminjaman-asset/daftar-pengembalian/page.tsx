"use client";
/* eslint-disable react-hooks/static-components */

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  RotateCcw, Clock, CheckCircle, Search, Check, X,
  ChevronsUpDown, ChevronUp, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from "lucide-react";

import {
  RETURN_STATUS_LABEL,
} from "./data";
import { peminjamanApi } from "@/lib/peminjaman-api";

import type { Pengembalian } from "./data";
import s from "./daftar-pengembalian.module.css";

type SortKey = "namaPeminjam" | "namaAsset" | "tanggalKembali" | "status";

const PAGE_SIZES = [5, 10, 20, 50];

function formatDate(date: string) {
  if (date === "-") return "-";

  return new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PengembalianPage() {
  const [returns, setReturns] = useState<Pengembalian[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [selected, setSelected] = useState<Pengembalian | null>(null);
  const [dialogType, setDialogType] = useState<"detail" | "selesai" | null>(null);
  const [form, setForm] = useState({ kondisi: "baik", catatan: "", pengecek: "" });
  const [toast, setToast] = useState("");
  // Sementara hanya di tampilan: waktu ubah status per data
  const [updatedAt, setUpdatedAt] = useState<Record<string, string>>({});

  useEffect(() => {
    peminjamanApi.returns.list()
      .then(setReturns)
      .catch((error) => setToast(error.message));
  }, []);

  const stats = useMemo(() => ({
    total: returns.length,
    menunggu: returns.filter((r) => r.status === "menunggu").length,
    selesai: returns.filter((r) => r.status === "dikembalikan").length,
  }), [returns]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = returns.filter((r) => {
      const cocokQuery =
        !q ||
        r.namaPeminjam.toLowerCase().includes(q) ||
        r.namaAsset.toLowerCase().includes(q) ||
        r.kode.toLowerCase().includes(q);

      const cocokStatus = !status || r.status === status;

      return cocokQuery && cocokStatus;
    });

    if (!sort) return list;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort(
      (a, b) => String(a[sort.key]).localeCompare(String(b[sort.key]), "id") * dir
    );
  }, [returns, query, status, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const toggleSort = (key: SortKey) => {
    setSort((prev) =>
      prev?.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }
    );
  };

  const showDetail = (item: Pengembalian) => {
    setSelected(item);
    setDialogType("detail");
  };

  const showComplete = (item: Pengembalian) => {
    setForm({ kondisi: "baik", catatan: "", pengecek: "" });
    setSelected(item);
    setDialogType("selesai");
  };

  const closeDialog = () => {
    setSelected(null);
    setDialogType(null);
  };

  // TODO: simpan ke backend
  const updateStatus = (id: Pengembalian["id"], newStatus: Pengembalian["status"]) => {
    setReturns((prev) =>
      prev.map((item) => item.id === id ? { ...item, status: newStatus } : item)
    );
    setUpdatedAt((prev) => ({
      ...prev,
      [String(id)]: new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    }));
    setToast("Status diperbarui");
  };

  const changeStatus = (item: Pengembalian, newStatus: Pengembalian["status"]) => {
    // Dikembalikan harus lewat form pengecekan dulu
    if (newStatus === "dikembalikan") return showComplete(item);
    updateStatus(item.id, newStatus);
  };

  const completeReturn = () => {
    if (!selected) return;
    if (!form.pengecek.trim()) return setToast("Nama pengecek wajib diisi");
    if (form.kondisi !== "baik" && !form.catatan.trim()) {
      return setToast("Catatan wajib diisi jika rusak");
    }
    updateStatus(selected.id, "dikembalikan");
    closeDialog();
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
      {/* STATISTIK */}
      <section className={s.stats}>
        <StatCard
          icon={<RotateCcw size={16} />}
          title="Total pengembalian"
          sub="Seluruh transaksi"
          value={stats.total}
        />

        <StatCard
          icon={<Clock size={16} />}
          title="Menunggu"
          sub="Belum dikembalikan"
          value={stats.menunggu}
        />

        <StatCard
          icon={<CheckCircle size={16} />}
          title="Selesai"
          sub="Sudah dikembalikan"
          value={stats.selesai}
        />
      </section>

      {/* TOOLBAR */}
      <div className={s.toolbar}>
        <label className={`${s.field} ${s.search}`}>
          <Search size={16} />
          <input
            type="search"
            placeholder="Cari peminjam, asset, kode..."
            aria-label="Cari pengembalian"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>

        <label className={s.field}>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter status"
          >
            <option value="">Semua status</option>
            <option value="menunggu">Menunggu</option>
            <option value="maintenance">Perawatan</option>
            <option value="dikembalikan">Dikembalikan</option>
            <option value="terlambat">Terlambat</option>
          </select>
        </label>
      </div>

      {/* TABEL */}
      <div className={s.tableCard}>
        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <SortHead k="namaPeminjam" label="Data Peminjam" />
                <SortHead k="namaAsset" label="Asset" />
                <SortHead k="tanggalKembali" label="Tanggal Kembali" />
                <SortHead k="status" label="Status" />
                <th>Updated</th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className={s.empty}>
                    Tidak ada data pengembalian yang cocok.
                  </td>
                </tr>
              )}

              {rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <button
                      type="button"
                      className={s.nameCell}
                      onClick={() => showDetail(item)}
                      title="Lihat detail"
                      style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer" }}
                    >
                      <b>{item.namaPeminjam}</b>
                      <small>{item.kode}</small>
                    </button>
                  </td>

                  <td>
                    <div className={s.nameCell}>
                      <b>{item.namaAsset}</b>
                      <small>{item.jumlah} unit</small>
                    </div>
                  </td>

                  <td>{formatDate(item.tanggalKembali)}</td>

                  <td>
                    <select
                      className={`${s.badge} ${s[item.status]}`}
                      value={item.status}
                      onChange={(e) => changeStatus(item, e.target.value as Pengembalian["status"])}
                      aria-label={`Ubah status ${item.kode}`}
                      style={{ cursor: "pointer" }}
                    >
                      {(["menunggu", "maintenance", "dikembalikan", "terlambat"] as const).map((v) => (
                        <option key={v} value={v} style={{ background: "var(--surface)", color: "var(--text)" }}>
                          {RETURN_STATUS_LABEL[v]}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td>{updatedAt[String(item.id)] ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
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

      {/* MODAL */}
      {dialogType && selected && (
        <div className={s.overlay} onClick={closeDialog}>
          <div
            className={s.dialog}
            style={{ maxHeight: "90vh", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={s.dialogHeader}>
              <h2>
                {dialogType === "detail"
                  ? "Detail Pengembalian"
                  : "Pengecekan Asset"}
              </h2>

              <button type="button" onClick={closeDialog} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <div className={s.dialogBody}>
              <div className={s.detailItem}>
                <small>Kode peminjaman</small>
                <b>{selected.kode}</b>
              </div>

              <div className={s.detailItem}>
                <small>Nama peminjam</small>
                <b>{selected.namaPeminjam}</b>
              </div>

              <div className={s.detailItem}>
                <small>Nama asset</small>
                <b>{selected.namaAsset}</b>
              </div>

              <div className={s.detailItem}>
                <small>Jumlah</small>
                <b>{selected.jumlah} unit</b>
              </div>

              <div className={s.detailItem}>
                <small>Tanggal peminjaman</small>
                <b>{formatDate(selected.tanggalPinjam)}</b>
              </div>

              <div className={s.detailItem}>
                <small>Batas pengembalian</small>
                <b>{formatDate(selected.tanggalKembali)}</b>
              </div>

              <div className={s.detailItem}>
                <small>Tanggal aktual kembali</small>
                <b>{formatDate(selected.tanggalAktual)}</b>
              </div>

              <div className={s.detailItem}>
                <small>Status</small>
                <span
                  className={`${s.badge} ${s[selected.status]}`}
                  style={{ justifySelf: "start", alignSelf: "flex-start" }}
                >
                  {RETURN_STATUS_LABEL[selected.status]}
                </span>
              </div>
            </div>

            {dialogType === "selesai" && (
              <div style={{ display: "grid", gap: 12, padding: "0 20px 16px" }}>
                <label>
                  Kondisi
                  <select
                    value={form.kondisi}
                    onChange={(e) => setForm({ ...form, kondisi: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--line)", background: "var(--surface)" }}
                  >
                    <option value="baik">Baik</option>
                    <option value="rusak_ringan">Rusak ringan</option>
                    <option value="rusak_berat">Rusak berat</option>
                  </select>
                </label>
                <label>
                  Catatan {form.kondisi !== "baik" && "(wajib)"}
                  <textarea
                    rows={3}
                    value={form.catatan}
                    onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--line)", background: "var(--surface)" }}
                  />
                </label>
                <label>
                  Nama pengecek
                  <input
                    value={form.pengecek}
                    maxLength={100}
                    onChange={(e) => setForm({ ...form, pengecek: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--line)", background: "var(--surface)" }}
                  />
                </label>
              </div>
            )}

            <div className={s.dialogActions}>
              <button
                type="button"
                className={s.cancelBtn}
                onClick={closeDialog}
              >
                Tutup
              </button>

              {dialogType === "selesai" && (
                <button
                  type="button"
                  className={s.confirmBtn}
                  onClick={completeReturn}
                >
                  <Check size={15} />
                  Simpan & kembalikan
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      <div className={`${s.toast} ${toast ? s.show : ""}`} role="status">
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