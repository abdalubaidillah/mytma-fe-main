"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Scanner } from "@yudiel/react-qr-scanner";

import { peminjamanApi } from "@/lib/peminjaman-api";
import { STATUS_LABEL } from "../daftar-asset/data";
import type { Asset } from "../daftar-asset/data";
import s from "./scan.module.css";

// Hasil scan bisa berupa link (…?kode=AST-001) atau kode biasa (AST-001)
function extractKode(raw: string): string {
  const text = raw.trim();
  try {
    const fromUrl = new URL(text).searchParams.get("kode");
    if (fromUrl) return fromUrl.trim().toUpperCase();
  } catch {
    // bukan URL, anggap sebagai kode biasa
  }
  return text.toUpperCase();
}

function ScanContent() {
  const searchParams = useSearchParams();
  const kodeFromLink = searchParams.get("kode");

  const [asset, setAsset] = useState<Asset | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const lookup = useCallback(async (raw: string) => {
    const kode = extractKode(raw);
    if (!kode) return;

    setLoading(true);
    setError("");
    try {
      const list = await peminjamanApi.assets.list();
      const found = list.find((a) => a.kode.toUpperCase() === kode);
      if (found) {
        setAsset(found);
      } else {
        setAsset(null);
        setError(`Asset dengan kode "${kode}" tidak ditemukan`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengambil data asset");
    } finally {
      setLoading(false);
    }
  }, []);

  // Dibuka lewat link QR: langsung tampilkan data asset
  useEffect(() => {
    if (kodeFromLink) lookup(kodeFromLink);
  }, [kodeFromLink, lookup]);

  const onManual = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    lookup(String(data.get("kode") ?? ""));
  };

  const reset = () => {
    setAsset(null);
    setError("");
  };

  return (
    <div className={s.page}>
      <h1 className={s.title}>Scan Asset</h1>

      {loading && <p>Memuat data asset...</p>}

      {!asset && !loading && (
        <>
          <div className={s.camera}>
            <Scanner
              paused={loading}
              constraints={{ facingMode: "environment" }}
              onScan={(results) => {
                const value = results?.[0]?.rawValue;
                if (value) lookup(value);
              }}
              onError={() =>
                setError("Kamera tidak bisa diakses. Gunakan input manual di bawah.")
              }
            />
          </div>

          <form className={s.manual} onSubmit={onManual}>
            <input
              name="kode"
              type="text"
              placeholder="Atau ketik/scan kode, mis. AST-001"
              autoComplete="off"
            />
            <button type="submit">Cari</button>
          </form>
        </>
      )}

      {error && <p className={s.error}>{error}</p>}

      {asset && (
        <div className={s.card}>
          <h2>{asset.nama}</h2>
          <dl>
            <dt>Kode</dt>
            <dd>{asset.kode}</dd>
            <dt>Kategori</dt>
            <dd>{asset.kategori}</dd>
            <dt>Jumlah</dt>
            <dd>{asset.jumlah} unit</dd>
            <dt>Status</dt>
            <dd>{STATUS_LABEL[asset.status]}</dd>
          </dl>
          <button type="button" onClick={reset}>
            Scan lagi
          </button>
        </div>
      )}
    </div>
  );
}

export default function ScanAssetPage() {
  return (
    <Suspense fallback={null}>
      <ScanContent />
    </Suspense>
  );
}