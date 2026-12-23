// DATA DUMMY. Ganti dengan response API nanti.

export type Status = "jatuh tempo" | "dipinjam" | "menunggu" | "ditolak";

export interface Peminjaman {
  id: string;
  aset: string;
  kode: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
  status: Status;
  jumlah?: number;
  alasan?: string;
}

export const STATUS_LABEL: Record<Status, string> = {
  "jatuh tempo": "Jatuh tempo",
  dipinjam: "Dipinjam",
  menunggu: "Menunggu",
  ditolak: "Ditolak",
};

const seed: Peminjaman[] = [
  {
    id: "2",
    aset: "Laptop Dell Latitude",
    kode: "PJM-026",
    peminjam: "Rizky Mahendra",
    tanggalPinjam: "2026-10-09",
    jatuhTempo: "2026-10-16",
    status: "dipinjam",
  },
];

export function buildInitialLoans(): Peminjaman[] {
  return [...seed];
}