// DATA DUMMY. Ganti dengan response API nanti.

export type Status = "jatuh tempo" | "dipinjam" | "menunggu";

export interface Peminjaman {
  id: string;
  aset: string;
  kode: string;
  peminjam: string;
  tanggalPinjam: string;
  jatuhTempo: string;
  status: Status;
}

export const STATUS_LABEL: Record<Status, string> = {
  "jatuh tempo": "Jatuh tempo",
  dipinjam: "Dipinjam",
  menunggu: "Menunggu",
};

const seed: Peminjaman[] = [
  {
    id: "1",
    aset: "Proyektor Epson",
    kode: "PJM-024",
    peminjam: "Fajar Nugroho",
    tanggalPinjam: "2026-10-08",
    jatuhTempo: "2026-10-12",
    status: "jatuh tempo",
  },
  {
    id: "2",
    aset: "Laptop Dell Latitude",
    kode: "PJM-026",
    peminjam: "Rizky Mahendra",
    tanggalPinjam: "2026-10-09",
    jatuhTempo: "2026-10-16",
    status: "dipinjam",
  },
  {
    id: "3",
    aset: "Monitor Samsung 24 inci",
    kode: "PJM-027",
    peminjam: "Bima Saputra",
    tanggalPinjam: "2026-10-09",
    jatuhTempo: "2026-10-19",
    status: "dipinjam",
  },
  {
    id: "4",
    aset: "Mikrofon nirkabel",
    kode: "PJM-028",
    peminjam: "Ayu Prameswari",
    tanggalPinjam: "2026-10-12",
    jatuhTempo: "2026-10-23",
    status: "dipinjam",
  },
  {
    id: "5",
    aset: "Tripod Manfrotto",
    kode: "PJM-029",
    peminjam: "Dewi Anggraini",
    tanggalPinjam: "2026-10-14",
    jatuhTempo: "2026-10-16",
    status: "menunggu",
  },
  {
    id: "6",
    aset: "Layar proyektor",
    kode: "PJM-030",
    peminjam: "Fajar Nugroho",
    tanggalPinjam: "2026-10-15",
    jatuhTempo: "2026-10-19",
    status: "menunggu",
  },
  {
    id: "7",
    aset: "Keyboard Logitech",
    kode: "PJM-031",
    peminjam: "Andi Firmansyah",
    tanggalPinjam: "2026-10-16",
    jatuhTempo: "2026-10-22",
    status: "dipinjam",
  },
  {
    id: "8",
    aset: "Mouse Logitech",
    kode: "PJM-032",
    peminjam: "Rina Amelia",
    tanggalPinjam: "2026-10-17",
    jatuhTempo: "2026-10-24",
    status: "dipinjam",
  },
  {
    id: "9",
    aset: "Kamera Canon",
    kode: "PJM-033",
    peminjam: "Doni Saputra",
    tanggalPinjam: "2026-10-18",
    jatuhTempo: "2026-10-25",
    status: "dipinjam",
  },
  {
    id: "10",
    aset: "Speaker JBL",
    kode: "PJM-034",
    peminjam: "Salsa Putri",
    tanggalPinjam: "2026-10-19",
    jatuhTempo: "2026-10-26",
    status: "dipinjam",
  },
  {
    id: "11",
    aset: "Kabel HDMI",
    kode: "PJM-035",
    peminjam: "Rizky Mahendra",
    tanggalPinjam: "2026-10-20",
    jatuhTempo: "2026-10-27",
    status: "dipinjam",
  },
  {
    id: "12",
    aset: "Laptop Lenovo",
    kode: "PJM-036",
    peminjam: "Bima Saputra",
    tanggalPinjam: "2026-10-21",
    jatuhTempo: "2026-10-28",
    status: "dipinjam",
  },
  {
    id: "13",
    aset: "Printer Epson",
    kode: "PJM-037",
    peminjam: "Ayu Prameswari",
    tanggalPinjam: "2026-10-22",
    jatuhTempo: "2026-10-29",
    status: "dipinjam",
  },
  {
    id: "14",
    aset: "Proyektor BenQ",
    kode: "PJM-038",
    peminjam: "Dewi Anggraini",
    tanggalPinjam: "2026-10-23",
    jatuhTempo: "2026-10-30",
    status: "dipinjam",
  },
  {
    id: "15",
    aset: "Webcam Logitech",
    kode: "PJM-039",
    peminjam: "Andi Firmansyah",
    tanggalPinjam: "2026-10-24",
    jatuhTempo: "2026-10-31",
    status: "dipinjam",
  },
  {
    id: "16",
    aset: "Headset Gaming",
    kode: "PJM-040",
    peminjam: "Rina Amelia",
    tanggalPinjam: "2026-10-25",
    jatuhTempo: "2026-11-01",
    status: "dipinjam",
  },
  {
    id: "17",
    aset: "Tablet Samsung",
    kode: "PJM-041",
    peminjam: "Doni Saputra",
    tanggalPinjam: "2026-10-26",
    jatuhTempo: "2026-11-02",
    status: "dipinjam",
  },
  {
    id: "18",
    aset: "Scanner Canon",
    kode: "PJM-042",
    peminjam: "Salsa Putri",
    tanggalPinjam: "2026-10-27",
    jatuhTempo: "2026-11-03",
    status: "dipinjam",
  },
];

export function buildInitialLoans(): Peminjaman[] {
  return [...seed];
}