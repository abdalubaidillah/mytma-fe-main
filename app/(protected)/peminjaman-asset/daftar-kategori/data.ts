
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
];
