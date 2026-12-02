// Aturan rekap kehadiran yang murni (tanpa database), dipakai report.ts dan diuji di report-rules.test.ts.
//
// Aturan per siswa per sesi (sama dengan daftar hadir guru):
//   ada catatan absensi              -> HADIR / TERLAMBAT (+ "tidak selesai" jika scan QR tanpa absen selesai)
//   izin/sakit/dispensasi disetujui  -> IZIN / SAKIT / DISPENSASI
//   sesi masih berjalan              -> BELUM (tidak dihitung sebagai alpa)
//   selain itu                       -> ALPA (MD-02: hanya dari sesi yang benar-benar dibuka dan sudah berakhir)

export type ReportStatus = "HADIR" | "TERLAMBAT" | "IZIN" | "SAKIT" | "DISPENSASI" | "ALPA" | "BELUM";

export type ReportCounts = Record<Exclude<ReportStatus, "BELUM">, number> & {
  /** Hadir lewat scan QR tetapi tidak absen selesai. Keterangan saja, tidak mengubah persentase. */
  tidakSelesai: number;
  /** Kehadiran yang ditandai guru secara manual (MD-01). Sudah termasuk di Hadir/Terlambat. */
  manual: number;
  /** Sesi yang sudah selesai (dasar persentase). */
  total: number;
  /** Persentase (hadir + terlambat + dispensasi) terhadap total, dibulatkan. `null` jika belum ada sesi. */
  percent: number | null;
};

export type ApprovedLeave = { studentId: number; type: "IZIN" | "SAKIT" | "DISPENSASI"; dateFrom: Date; dateTo: Date };
export type AttendanceRecord = { status: "HADIR" | "TERLAMBAT"; checkOutAt: Date | null; method: "QR" | "MANUAL" };

/** "YYYY-MM-DD" ditambah n hari. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function emptyCounts(): ReportCounts {
  return { HADIR: 0, TERLAMBAT: 0, IZIN: 0, SAKIT: 0, DISPENSASI: 0, ALPA: 0, tidakSelesai: 0, manual: 0, total: 0, percent: null };
}

/**
 * Menghitung total dan persentase. Dispensasi dihitung hadir karena siswa sedang menjalankan
 * tugas sekolah (lomba, OSIS, PKL), sedangkan izin dan sakit tidak.
 */
export function finalize(c: ReportCounts): ReportCounts {
  c.total = c.HADIR + c.TERLAMBAT + c.IZIN + c.SAKIT + c.DISPENSASI + c.ALPA;
  c.percent = c.total ? Math.round(((c.HADIR + c.TERLAMBAT + c.DISPENSASI) / c.total) * 100) : null;
  return c;
}

export function sumCounts(list: ReportCounts[]) {
  const acc = emptyCounts();
  for (const c of list) {
    for (const k of ["HADIR", "TERLAMBAT", "IZIN", "SAKIT", "DISPENSASI", "ALPA", "tidakSelesai", "manual"] as const) acc[k] += c[k];
  }
  return finalize(acc);
}

/** Izin/sakit/dispensasi yang disetujui dan mencakup tanggal sesi ("YYYY-MM-DD"). */
export function leaveFor<T extends ApprovedLeave>(leaves: T[], studentId: number, sessionDate: string) {
  const day = new Date(`${sessionDate}T00:00:00Z`).getTime();
  return leaves.find((l) => l.studentId === studentId && l.dateFrom.getTime() <= day && l.dateTo.getTime() >= day);
}

export function statusFor(
  attendance: { status: "HADIR" | "TERLAMBAT" } | undefined,
  leave: { type: "IZIN" | "SAKIT" | "DISPENSASI" } | undefined,
  sessionOpen: boolean,
): ReportStatus {
  if (attendance) return attendance.status;
  if (leave) return leave.type;
  return sessionOpen ? "BELUM" : "ALPA";
}

/** Hadir lewat QR tetapi tidak absen selesai setelah sesi berakhir. Absen manual tidak punya absen selesai. */
export function isCheckoutMissing(attendance: AttendanceRecord | undefined, sessionOpen: boolean) {
  return !!attendance && attendance.method === "QR" && !attendance.checkOutAt && !sessionOpen;
}

/** Menambahkan satu sesi ke hitungan siswa. */
export function addToCounts(c: ReportCounts, status: ReportStatus, attendance: AttendanceRecord | undefined, sessionOpen: boolean) {
  if (status !== "BELUM") c[status]++;
  if (isCheckoutMissing(attendance, sessionOpen)) c.tidakSelesai++;
  if (attendance?.method === "MANUAL") c.manual++;
}

export type AttentionThresholds = { alpaMin: number; lateMin: number };

/** MD-08: siswa perlu perhatian jika alpa atau terlambat mencapai batas dalam periode. */
export function needsAttention(c: Pick<ReportCounts, "ALPA" | "TERLAMBAT">, t: AttentionThresholds) {
  const reasons: ("ALPA" | "TERLAMBAT")[] = [];
  if (c.ALPA >= t.alpaMin) reasons.push("ALPA");
  if (c.TERLAMBAT >= t.lateMin) reasons.push("TERLAMBAT");
  return reasons;
}

/** Membaca filter tanggal dari URL; default awal bulan ini sampai hari ini. Maksimal 1 tahun. */
export function parsePeriod(dari: unknown, sampai: unknown, today: string) {
  const valid = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  let from = valid(dari) ? dari : `${today.slice(0, 7)}-01`;
  let to = valid(sampai) ? sampai : today;
  if (from > to) [from, to] = [to, from];
  if (from < addDays(to, -366)) from = addDays(to, -366);
  return { from, to };
}
