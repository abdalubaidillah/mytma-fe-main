// DATA DUMMY. Ganti dengan response API nanti.
export type Status = "tersedia" | "dipinjam" | "perawatan";

export interface Asset {
  nama: string;
  kode: string;
  kategori: string;
  jumlah: number;
  status: Status;
  gambar?: string; // URL atau data gambar
}

export const CATEGORIES = [
  "Perangkat IT",
];

export const STATUS_LABEL: Record<Status, string> = {
  tersedia: "Tersedia",
  dipinjam: "Dipinjam",
  perawatan: "Perawatan",
};

export function buildInitialTools(): Asset[] {
  return [
    {
      nama: "Laptop Dell Latitude",
      kode: "AST-001",
      kategori: "Perangkat IT",
      jumlah: 5,
      status: "dipinjam",
    },
  ];
}