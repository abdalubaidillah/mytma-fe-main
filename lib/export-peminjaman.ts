export type Peminjaman = {
  kode: string;
  aset: string;
  peminjam: string;
  tanggalPinjam: string; // format yyyy-mm-dd
  jatuhTempo: string; // format yyyy-mm-dd
  status: string;
};

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const fmtTanggal = (v: string) =>
  v
    ? new Date(v + "T00:00:00").toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";

const fmtStatus = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

/**
 * Export laporan peminjaman untuk SATU bulan saja (default: bulan berjalan).
 * Mengembalikan jumlah baris yang diexport (0 jika tidak ada data).
 */
export async function exportPeminjamanBulanan(
  data: Peminjaman[],
  date: Date = new Date()
): Promise<number> {
  const tahun = date.getFullYear();
  const bulan = date.getMonth();
  const namaBulan = BULAN[bulan];
  const prefix = `${tahun}-${String(bulan + 1).padStart(2, "0")}`;

  // Hanya peminjaman dengan tanggal pinjam di bulan & tahun tersebut
  const rows = data.filter((d) => d.tanggalPinjam.startsWith(prefix));

  if (rows.length === 0) return 0;

  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`${namaBulan} ${tahun}`);

  // Judul laporan
  ws.mergeCells("A1:G1");
  const title = ws.getCell("A1");
  title.value = `Laporan Peminjaman Aset - ${namaBulan} ${tahun}`;
  title.font = { bold: true, size: 14 };
  ws.addRow([]);

  // Header kolom
  const header = ws.addRow([
    "No", "ID", "Nama Aset", "Peminjam", "Tanggal Pinjam", "Jatuh Tempo", "Status",
  ]);
  header.font = { bold: true };
  header.eachCell((c) => {
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF4F4F5" },
    };
    c.border = { bottom: { style: "thin" } };
  });

  // Isi data
  rows.forEach((r, i) => {
    ws.addRow([
      i + 1,
      r.kode,
      r.aset,
      r.peminjam,
      fmtTanggal(r.tanggalPinjam),
      fmtTanggal(r.jatuhTempo),
      fmtStatus(r.status),
    ]);
  });

  // Lebar kolom
  [6, 12, 30, 24, 18, 18, 14].forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });

  // Download file
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `laporan-peminjaman-${prefix}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);

  return rows.length;
}