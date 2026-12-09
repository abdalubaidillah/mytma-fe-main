
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RotateCcw,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  Eye,
  Check,
  X,
} from "lucide-react";

import {
  INITIAL_RETURNS,
  RETURN_STATUS_LABEL,
} from "./data";

import type { Pengembalian, ReturnStatus } from "./data";
import s from "./daftar-pengembalian.module.css";

const PAGE_SIZE = 6;

function formatDate(date: string) {
  if (date === "-") return "-";

  return new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PengembalianPage() {
  const [returns, setReturns] = useState<Pengembalian[]>(INITIAL_RETURNS);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Pengembalian | null>(null);
  const [dialogType, setDialogType] = useState<"detail" | "proses" | null>(null);
  const [toast, setToast] = useState("");

  const stats = useMemo(() => ({
    total: returns.length,
    menunggu: returns.filter((r) => r.status === "menunggu").length,
    selesai: returns.filter((r) => r.status === "dikembalikan").length,
  }), [returns]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return returns.filter((r) => {
      const cocokQuery =
        !q ||
        r.namaPeminjam.toLowerCase().includes(q) ||
        r.namaAsset.toLowerCase().includes(q) ||
        r.kode.toLowerCase().includes(q);

      const cocokStatus = !status || r.status === status;

      return cocokQuery && cocokStatus;
    });
  }, [returns, query, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showDetail = (item: Pengembalian) => {
    setSelected(item);
    setDialogType("detail");
  };

  const showProcess = (item: Pengembalian) => {
    setSelected(item);
    setDialogType("proses");
  };

  const closeDialog = () => {
    setSelected(null);
    setDialogType(null);
  };

  const processReturn = () => {
    if (!selected) return;

    // TODO backend: PUT /api/pengembalian/:id
    setReturns((prev) =>
      prev.map((item) =>
        item.id === selected.id
          ? {
              ...item,
              status: "dikembalikan" as ReturnStatus,
              tanggalAktual: new Date().toISOString().slice(0, 10),
            }
          : item
      )
    );

    closeDialog();
    setToast("Pengembalian berhasil diproses");
  };

  return (
    <div className={s.page}>
      {/* HEADER */}
      <section className={s.hero}>
        <div>
          <small>ASSET MANAGEMENT / PENGEMBALIAN</small>
          <h1>Pengembalian Asset</h1>
          <p>Kelola dan pantau proses pengembalian asset perusahaan.</p>
        </div>
        <RotateCcw className={s.heroIcon} size={100} />
      </section>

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

      {/* TABEL */}
      <section className={s.card}>
        <div className={s.toolbar}>
          <label className={`${s.field} ${s.search}`}>
            <Search size={16} />
            <input
              type="search"
              placeholder="Cari peminjam, asset, kode..."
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
              <option value="dikembalikan">Dikembalikan</option>
              <option value="terlambat">Terlambat</option>
            </select>
          </label>
        </div>

        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Data peminjam</th>
                <th>Asset</th>
                <th>Tanggal kembali</th>
                <th>Status</th>
                <th>Aksi</th>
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
                    <div className={s.person}>
                      <div className={s.avatar}>
                        {item.namaPeminjam.charAt(0)}
                      </div>
                      <div>
                        <b>{item.namaPeminjam}</b>
                        <small>{item.kode}</small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className={s.asset}>
                      <b>{item.namaAsset}</b>
                      <small>{item.jumlah} unit</small>
                    </div>
                  </td>

                  <td>{formatDate(item.tanggalKembali)}</td>

                  <td>
                    <span className={`${s.badge} ${s[item.status]}`}>
                      {RETURN_STATUS_LABEL[item.status]}
                    </span>
                  </td>

                  <td>
                    <div className={s.actions}>
                      <button
                        className={s.detailBtn}
                        onClick={() => showDetail(item)}
                        title="Lihat detail"
                      >
                        <Eye size={15} />
                      </button>

                      {item.status !== "dikembalikan" && (
                        <button
                          className={s.processBtn}
                          onClick={() => showProcess(item)}
                        >
                          <Check size={14} />
                          Proses
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className={s.foot}>
          <span>
            {filtered.length
              ? `Menampilkan ${start + 1}–${start + rows.length} dari ${filtered.length} data`
              : "Menampilkan 0 data"}
          </span>

          <div className={s.pager}>
            <button
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              ‹
            </button>

            <span>{current} / {pages}</span>

            <button
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* MODAL */}
      {dialogType && selected && (
        <div className={s.overlay} onClick={closeDialog}>
          <div
            className={s.dialog}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={s.dialogHeader}>
              <h2>
                {dialogType === "detail"
                  ? "Detail Pengembalian"
                  : "Proses Pengembalian"}
              </h2>

              <button onClick={closeDialog} aria-label="Tutup">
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
                <b>{RETURN_STATUS_LABEL[selected.status]}</b>
              </div>
            </div>

            <div className={s.dialogActions}>
              <button
                className={s.cancelBtn}
                onClick={closeDialog}
              >
                Tutup
              </button>

              {dialogType === "proses" && (
                <button
                  className={s.confirmBtn}
                  onClick={processReturn}
                >
                  <Check size={15} />
                  Konfirmasi pengembalian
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
  icon: React.ReactNode;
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
