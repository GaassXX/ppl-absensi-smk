// Ekspor rekap kehadiran ke Excel (S3-03, FR-16, MG-15), dari src/app/admin/laporan/excel/route.ts.
// Isi file harus sama persis dengan aplikasi lama: urutan baris, judul kolom, angka, dan lebar kolom.
import ExcelJS from "exceljs";
import { getClassReport, parsePeriod } from "#lib/server/attendance/report.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { getClassesOn } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ locals, url }) => {
  const admin = requireRole(locals, "ADMIN");
  const params = url.searchParams;
  const { from, to } = parsePeriod(params.get("dari"), params.get("sampai"), schoolNow().date);
  const cls = (await getClassesOn(to)).find((c) => c.name === params.get("kelas"));
  if (!cls) {
    return new Response("Kelas tidak ditemukan pada tahun ajaran periode ini.", { status: 400 });
  }
  const className = cls.name;
  const report = await getClassReport(cls, from, to);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Absensi SMK Putra Perdana";
  const sheet = workbook.addWorksheet("Rekap");

  sheet.addRow(["Rekap Kehadiran Siswa"]).font = { bold: true, size: 14 };
  sheet.addRow([`Kelas: ${className}`]);
  sheet.addRow([`Periode: ${from} s.d. ${to}`]);
  sheet.addRow([`Jumlah sesi: ${report.sessionCount}`]);
  sheet.addRow([]);

  const header = sheet.addRow([
    "No",
    "NIS",
    "Nama",
    "Hadir",
    "Terlambat",
    "Izin",
    "Sakit",
    "Dispensasi",
    "PKL",
    "Izin menunggu",
    "Alpa",
    "Tidak absen selesai",
    "Absen manual",
    "Kehadiran (%)",
    "Hari izin",
    "Hari sakit",
  ]);
  header.font = { bold: true };
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    cell.border = { bottom: { style: "thin" } };
  });

  report.rows.forEach((r, i) => {
    const c = r.counts;
    sheet.addRow([
      i + 1,
      r.nis,
      r.name,
      c.HADIR,
      c.TERLAMBAT,
      c.IZIN,
      c.SAKIT,
      c.DISPENSASI,
      c.PKL,
      c.MENUNGGU,
      c.ALPA,
      c.tidakSelesai,
      c.manual,
      c.percent ?? "-",
      c.hariIzin,
      c.hariSakit,
    ]);
  });
  const t = report.totals;
  sheet.addRow([
    "",
    "",
    "Total",
    t.HADIR,
    t.TERLAMBAT,
    t.IZIN,
    t.SAKIT,
    t.DISPENSASI,
    t.PKL,
    t.MENUNGGU,
    t.ALPA,
    t.tidakSelesai,
    t.manual,
    t.percent ?? "-",
    t.hariIzin,
    t.hariSakit,
  ]).font = { bold: true };

  sheet.columns.forEach((col, i) => {
    col.width = [5, 14, 32, 8, 11, 8, 8, 11, 8, 14, 8, 18, 13, 14, 10, 10][i];
  });
  sheet.addRow([]);
  sheet.addRow([
    "Keterangan: Hadir sampai Kehadiran dihitung per pelajaran (sesi absensi). Izin menunggu = tidak absen dan izinnya belum dikonfirmasi wali kelas (menjadi Alpa jika ditolak). PKL = pelajaran saat siswa PKL, tidak dihitung hadir maupun tidak hadir. Alpa = tidak absen dan tidak ada izin/sakit/dispensasi/PKL. Tidak absen selesai = hadir lewat QR tetapi tidak absen selesai. Absen manual = kehadiran yang ditandai guru (sudah termasuk di Hadir/Terlambat). Persentase = (Hadir + Terlambat + Dispensasi) / jumlah sesi, tanpa sesi saat PKL. Sesi kegiatan sekolah tidak termasuk.",
  ]);
  sheet.addRow([
    "Hari izin dan Hari sakit dihitung per hari untuk rapor: hari sekolah kelas itu (ada jadwal pelajaran, bukan hari libur) yang tertutup izin/sakit yang disetujui, sampai hari ini, tanpa hari siswa tetap hadir di salah satu pelajaran.",
  ]);

  const buffer = await workbook.xlsx.writeBuffer();
  await logAudit({ userId: admin.id, action: "REPORT_EXPORT", detail: { className, from, to } });

  const filename = `rekap-${className.replace(/\s+/g, "-")}-${from}-sd-${to}.xlsx`;
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
};
