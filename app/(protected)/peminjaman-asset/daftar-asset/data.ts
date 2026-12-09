// DATA DUMMY. Ganti dengan response API nanti.
export type Status = "tersedia" | "dipinjam" | "perawatan";

export interface Asset {
  nama: string;
  kode: string;
  kategori: string;
  jumlah: number;
  status: Status;
}

export const CATEGORIES = [
  "Perangkat IT", "Perlengkapan rapat", "Dokumentasi",
  "Peralatan cetak", "Furnitur", "Alat tulis kantor",
];

export const STATUS_LABEL: Record<Status, string> = {
  tersedia: "Tersedia",
  dipinjam: "Dipinjam",
  perawatan: "Perawatan",
};

const seed: [string, string, string, number, Status][] = [
  ["Laptop Dell Latitude", "AST-001", "Perangkat IT", 5, "dipinjam"],
  ["Proyektor Epson", "AST-019", "Perlengkapan rapat", 2, "dipinjam"],
  ["Kamera Canon EOS", "AST-031", "Dokumentasi", 3, "tersedia"],
  ["Monitor LG 24 inci", "AST-006", "Perangkat IT", 8, "perawatan"],
  ["Tripod Manfrotto", "AST-032", "Dokumentasi", 4, "tersedia"],
  ["Printer Brother HL", "AST-058", "Peralatan cetak", 2, "tersedia"],
];

const filler: [string, string][] = [
  ["Laptop Lenovo ThinkPad", "Perangkat IT"],
  ["Speaker Konferensi", "Perlengkapan rapat"],
  ["Mikrofon Nirkabel", "Dokumentasi"],
  ["Scanner Canon", "Peralatan cetak"],
  ["Kursi Lipat", "Furnitur"],
  ["Stapler Heavy Duty", "Alat tulis kantor"],
  ["Whiteboard Portabel", "Perlengkapan rapat"],
  ["Hard Disk Eksternal", "Perangkat IT"],
];

// Total 64 data: 46 tersedia, 16 dipinjam, 2 perawatan
export function buildInitialTools(): Asset[] {
  const rest: Status[] = [
    ...Array<Status>(43).fill("tersedia"),
    ...Array<Status>(14).fill("dipinjam"),
    "perawatan",
  ];
  const used = new Set(seed.map((s) => s[1]));
  const list: Asset[] = seed.map(([nama, kode, kategori, jumlah, status]) => ({
    nama, kode, kategori, jumlah, status,
  }));

  for (let i = 0; i < 58; i++) {
    const f = filler[i % filler.length];
    let n = i + 2;
    let kode: string;
    do {
      kode = "AST-" + String(n++).padStart(3, "0");
    } while (used.has(kode));
    used.add(kode);
    list.push({
      nama: f[0] + (i >= filler.length ? " #" + (Math.floor(i / filler.length) + 1) : ""),
      kode,
      kategori: f[1],
      jumlah: (i % 9) + 1,
      status: rest[(i * 7) % 58],
    });
  }
  return list;
}