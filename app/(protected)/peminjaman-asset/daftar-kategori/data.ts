
export type Category = {
  id: number;
  nama: string;
  deskripsi: string;
  jumlahAsset: number;
};

export const buildInitialCategories = (): Category[] => [
  {
    id: 1,
    nama: "Perangkat IT",
    deskripsi: "Perangkat teknologi informasi",
    jumlahAsset: 17,
  },
  {
    id: 2,
    nama: "Perlengkapan rapat",
    deskripsi: "Perlengkapan untuk kebutuhan rapat",
    jumlahAsset: 16,
  },
  {
    id: 3,
    nama: "Dokumentasi",
    deskripsi: "Peralatan untuk dokumentasi",
    jumlahAsset: 9,
  },
  {
    id: 4,
    nama: "Peralatan cetak",
    deskripsi: "Peralatan untuk mencetak dokumen",
    jumlahAsset: 8,
  },
  {
    id: 5,
    nama: "Furnitur",
    deskripsi: "Perabot dan furnitur kantor",
    jumlahAsset: 7,
  },
  {
    id: 6,
    nama: "Alat tulis kantor",
    deskripsi: "Perlengkapan alat tulis kantor",
    jumlahAsset: 7,
  },
];
