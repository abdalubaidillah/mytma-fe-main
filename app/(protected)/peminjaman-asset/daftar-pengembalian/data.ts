
export type ReturnStatus = "menunggu" | "dikembalikan" | "terlambat";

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
  {
    id: 2,
    kode: "PJM-002",
    namaPeminjam: "Siti Aminah",
    namaAsset: "Proyektor Epson",
    jumlah: 1,
    tanggalPinjam: "2026-12-02",
    tanggalKembali: "2026-12-08",
    tanggalAktual: "-",
    status: "terlambat",
  },
  {
    id: 3,
    kode: "PJM-003",
    namaPeminjam: "Rian Setiawan",
    namaAsset: "Kamera Canon EOS",
    jumlah: 1,
    tanggalPinjam: "2026-12-01",
    tanggalKembali: "2026-12-05",
    tanggalAktual: "2026-12-05",
    status: "dikembalikan",
  },
  {
    id: 4,
    kode: "PJM-004",
    namaPeminjam: "Dina Putri",
    namaAsset: "Monitor LG 24 inci",
    jumlah: 2,
    tanggalPinjam: "2026-12-04",
    tanggalKembali: "2026-12-10",
    tanggalAktual: "-",
    status: "menunggu",
  },
  {
    id: 5,
    kode: "PJM-005",
    namaPeminjam: "Budi Santoso",
    namaAsset: "Tripod Manfrotto",
    jumlah: 1,
    tanggalPinjam: "2026-12-02",
    tanggalKembali: "2026-12-07",
    tanggalAktual: "2026-12-07",
    status: "dikembalikan",
  },
  {
    id: 6,
    kode: "PJM-006",
    namaPeminjam: "Fajar Ramadhan",
    namaAsset: "Printer Brother HL",
    jumlah: 1,
    tanggalPinjam: "2026-12-03",
    tanggalKembali: "2026-12-08",
    tanggalAktual: "-",
    status: "terlambat",
  },
];
