async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : "Permintaan backend gagal"
    );
  }

  return data as T;
}

export type CategoryApi = {
  id: number;
  nama: string;
  deskripsi: string;
  jumlahAsset: number;
};

export type AssetApi = {
  nama: string;
  kode: string;
  kategori: string;
  jumlah: number;
  gambar?: string | null;
  status: "tersedia" | "dipinjam" | "perawatan";
};

export type LoanApi = {
  id: string;
  aset: string;
  kode: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
  status: "jatuh tempo" | "dipinjam" | "menunggu" | "ditolak";
};

export type ReturnApi = {
  id: number;
  kode: string;
  namaPeminjam: string;
  namaAsset: string;
  jumlah: number;
  tanggalPinjam: string;
  tanggalKembali: string;
  tanggalAktual: string;
  status: "menunggu" | "maintenance" | "dikembalikan" | "terlambat";
};

type AssetCreatePayload = Omit<AssetApi, "kode">;
type AssetUpdatePayload = {
  nama: string;
  kategori: string;
  jumlah: number;
  gambar?: string | null;
  status?: AssetApi["status"];
};
type LoanCreatePayload = {
  aset: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
};
type LoanUpdatePayload = LoanCreatePayload & {
  status?: string;
};
type PengecekanPayload = {
  kondisi: "baik" | "rusak_ringan" | "rusak_berat";
  catatan: string;
  pengecek: string;
};

export const peminjamanApi = {
  categories: {
    list: () => request<CategoryApi[]>("/api/kategori"),
    create: (payload: { nama: string; deskripsi: string }) =>
      request<CategoryApi>("/api/kategori", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: number, payload: { nama: string; deskripsi: string }) =>
      request<CategoryApi>(`/api/kategori/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    delete: (id: number) =>
      request<void>(`/api/kategori/${id}`, { method: "DELETE" }),
  },
  assets: {
    list: () => request<AssetApi[]>("/api/assets"),
    create: (payload: AssetCreatePayload) =>
      request<AssetApi>("/api/assets", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (kode: string, payload: AssetUpdatePayload) =>
      request<AssetApi>(`/api/assets/${encodeURIComponent(kode)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    delete: (kode: string) =>
      request<void>(`/api/assets/${encodeURIComponent(kode)}`, {
        method: "DELETE",
      }),
  },
  loans: {
    list: () => request<LoanApi[]>("/api/peminjaman"),
    create: (payload: LoanCreatePayload) =>
      request<LoanApi>("/api/peminjaman", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: LoanUpdatePayload) =>
      request<LoanApi>(`/api/peminjaman/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>(`/api/peminjaman/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },
  returns: {
    list: () => request<ReturnApi[]>("/api/pengembalian"),
    process: (id: number) =>
      request<ReturnApi>(`/api/pengembalian/${id}/proses`, {
        method: "POST",
      }),
    complete: (id: number, payload: PengecekanPayload) =>
      request<ReturnApi>(`/api/pengembalian/${id}/selesai`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
};
