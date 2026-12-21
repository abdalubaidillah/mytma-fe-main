export type ReturnStatus = "menunggu" | "maintenance" | "dikembalikan" | "terlambat";

export interface Pengembalian {
  id: number;
  kode: string;
  namaPeminjam: string;
  namaAsset: string;
  jumlah: number;
  tanggalPinjam: string;
  tanggalKembali: string;
  tanggalAktual: string;
  status: ReturnStatus;
}

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  menunggu: "Menunggu",
  maintenance: "Maintenance",
  dikembalikan: "Dikembalikan",
  terlambat: "Terlambat",
};

// DATA DUMMY. Ganti dengan response API nanti.
export const INITIAL_RETURNS: Pengembalian[] = [
  {
    id: 1,
    kode: "PJM-001",
    namaPeminjam: "Andi Saputra",
    namaAsset: "Laptop Dell Latitude",
    jumlah: 1,
    tanggalPinjam: "2026-12-01",
    tanggalKembali: "2026-12-09",
    tanggalAktual: "-",
    status: "menunggu",
  },
];
