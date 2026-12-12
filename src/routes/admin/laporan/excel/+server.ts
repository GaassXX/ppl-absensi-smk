// Ekspor rekap kehadiran ke Excel (S3-03, FR-16, MG-15), dari src/app/admin/laporan/excel/route.ts.
// Isi file harus sama persis dengan aplikasi lama: urutan baris, judul kolom, angka, dan lebar kolom.
import ExcelJS from "exceljs";
import { parseReportKind } from "#lib/attendance/labels.js";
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
  // D-28: rekap harian (absen harian wali kelas) tidak punya kolom Hari izin dan Hari sakit, karena sudah per hari.
  const kind = parseReportKind(params.get("jenis"));
  const daily = kind === "HARIAN";
  const report = await getClassReport(cls, from, to, kind);
  const dayColumns = (izin: number | string, sakit: number | string) => (daily ? [] : [izin, sakit]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Absensi SMK Putra Perdana";
  const sheet = workbook.addWorksheet("Rekap");

  sheet.addRow([daily ? "Rekap Absen Harian Siswa" : "Rekap Kehadiran Siswa"]).font = { bold: true, size: 14 };
  sheet.addRow([`Kelas: ${className}`]);
  sheet.addRow([`Periode: ${from} s.d. ${to}`]);
  sheet.addRow([daily ? `Jumlah hari absen harian: ${report.sessionCount}` : `Jumlah sesi: ${report.sessionCount}`]);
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
    daily ? "Tidak absen pulang" : "Tidak absen selesai",
    "Absen manual",
    "Kehadiran (%)",
    ...dayColumns("Hari izin", "Hari sakit"),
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
      ...dayColumns(c.hariIzin, c.hariSakit),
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
    ...dayColumns(t.hariIzin, t.hariSakit),
  ]).font = { bold: true };

  sheet.columns.forEach((col, i) => {
    col.width = [5, 14, 32, 8, 11, 8, 8, 11, 8, 14, 8, 18, 13, 14, 10, 10][i];
  });
  sheet.addRow([]);
  if (daily) {
    sheet.addRow([
      "Keterangan: Hadir sampai Kehadiran dihitung per hari, dari absen harian yang dibuka wali kelas (absen pagi dan absen pulang). Terlambat = absen pagi lewat dari jam masuk ditambah batas terlambat. Izin menunggu = tidak absen pagi dan izinnya belum dikonfirmasi wali kelas (menjadi Alpa jika ditolak). PKL = hari saat siswa PKL, tidak dihitung hadir maupun tidak hadir. Alpa = tidak absen pagi dan tidak ada izin/sakit/dispensasi/PKL. Tidak absen pulang = absen pagi tetapi tidak absen pulang. Absen manual = kehadiran yang ditandai wali kelas (sudah termasuk di Hadir/Terlambat). Persentase = (Hadir + Terlambat + Dispensasi) / jumlah hari absen harian, tanpa hari PKL. Rekap per pelajaran dicatat terpisah.",
    ]);
  } else
    sheet.addRow([
      "Keterangan: Hadir sampai Kehadiran dihitung per pelajaran (sesi absensi). Izin menunggu = tidak absen dan izinnya belum dikonfirmasi wali kelas (menjadi Alpa jika ditolak). PKL = pelajaran saat siswa PKL, tidak dihitung hadir maupun tidak hadir. Alpa = tidak absen dan tidak ada izin/sakit/dispensasi/PKL. Tidak absen selesai = hadir lewat QR tetapi tidak absen selesai. Absen manual = kehadiran yang ditandai guru (sudah termasuk di Hadir/Terlambat). Persentase = (Hadir + Terlambat + Dispensasi) / jumlah sesi, tanpa sesi saat PKL. Sesi kegiatan sekolah tidak termasuk.",
    ]);
  if (!daily)
    sheet.addRow([
      "Hari izin dan Hari sakit dihitung per hari untuk rapor: hari sekolah kelas itu (ada jadwal pelajaran, bukan hari libur) yang tertutup izin/sakit yang disetujui, sampai hari ini, tanpa hari siswa tetap hadir di salah satu pelajaran.",
    ]);

  const buffer = await workbook.xlsx.writeBuffer();
  await logAudit({ userId: admin.id, action: "REPORT_EXPORT", detail: { className, from, to, kind } });

  const filename = `rekap-${daily ? "harian-" : ""}${className.replace(/\s+/g, "-")}-${from}-sd-${to}.xlsx`;
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
};
