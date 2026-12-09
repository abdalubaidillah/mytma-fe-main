"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Package,
  Clock,
  Users,
  Search,
  Plus,
} from "lucide-react";

import { STATUS_LABEL, buildInitialLoans } from "./data";
import type { Peminjaman, Status } from "./data";
import s from "./daftar-peminjaman.module.css";

const PAGE_SIZE = 6;

function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) {
    return Array.from({ length: pages }, (_, i) => i + 1);
  }

  const nums = Array.from(
    new Set([1, pages, page - 1, page, page + 1])
  )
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
  const [openMenu, setOpenMenu] = useState<string | null>(null);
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

  // Pencarian dan filter
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return loans.filter(
      (t) =>
        (!status || t.status === status) &&
        (
          !q ||
          t.aset.toLowerCase().includes(q) ||
          t.peminjam.toLowerCase().includes(q) ||
          t.kode.toLowerCase().includes(q)
        )
    );
  }, [loans, query, status]);

  // Pagination
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  // Tutup menu saat klik di luar dan shortcut pencarian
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

  // Notifikasi otomatis hilang
  useEffect(() => {
    if (!toast) return;

    const id = setTimeout(() => setToast(""), 2000);

    return () => clearTimeout(id);
  }, [toast]);

  // Aksi menu
  const handleMenuAction = (
    act: "detail" | "ubah" | "hapus",
    kode: string
  ) => {
    setOpenMenu(null);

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

      {/* Daftar peminjaman */}
      <section className={s.card}>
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
        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Nama aset</th>
                <th>Peminjam</th>
                <th>Tanggal pinjam</th>
                <th>Jatuh tempo</th>
                <th>Status</th>
                <th>
                  <span className={s.srOnly}>Aksi</span>
                </th>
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
                    <div className={s.tool}>
                      <div className={s.ic}>
                        <Package size={16} />
                      </div>

                      <div>
                        <b>{t.aset}</b>
                        <small>{t.kode}</small>
                      </div>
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

                  <td className={s.rowActions}>
                    <button
                      className={s.more}
                      type="button"
                      aria-label={`Aksi untuk ${t.kode}`}
                      aria-haspopup="menu"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenu(
                          openMenu === t.kode ? null : t.kode
                        );
                      }}
                    >
                      •••
                    </button>

                    {openMenu === t.kode && (
                      <div
                        className={s.menu}
                        role="menu"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          role="menuitem"
                          onClick={() =>
                            handleMenuAction("detail", t.kode)
                          }
                        >
                          Lihat detail
                        </button>

                        <button
                          role="menuitem"
                          onClick={() =>
                            handleMenuAction("ubah", t.kode)
                          }
                        >
                          Ubah
                        </button>

                        <button
                          role="menuitem"
                          className={s.danger}
                          onClick={() =>
                            handleMenuAction("hapus", t.kode)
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
              ? `Menampilkan ${start + 1}–${start + rows.length} dari ${filtered.length} peminjaman`
              : "Menampilkan 0 peminjaman"}
          </span>

          <div className={s.pager}>
            <button
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              aria-label="Sebelumnya"
            >
              ‹
            </button>

            {pageList(current, pages).map((n, i) =>
              n === "…" ? (
                <button key={`gap${i}`} disabled>
                  …
                </button>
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