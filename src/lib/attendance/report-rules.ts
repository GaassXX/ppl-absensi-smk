// Aturan rekap kehadiran yang murni (tanpa database), dipakai report.ts, roster.ts, dashboard.ts,
// dan beranda siswa, lalu diuji di report-rules.test.ts.
//
// Aturan per siswa per sesi (sama di daftar hadir, dashboard, beranda siswa, dan laporan):
//   ada catatan absensi              -> HADIR / TERLAMBAT (+ "tidak selesai" jika scan QR tanpa absen selesai)
//   izin/sakit/dispensasi disetujui  -> IZIN / SAKIT / DISPENSASI
//   sedang PKL (D-27)                -> PKL (tidak dihitung hadir maupun tidak hadir)
//   izin/sakit masih menunggu        -> MENUNGGU (PU-10: tidak dihitung alpa sampai diputuskan;
//                                       jika ditolak, sesi itu menjadi alpa)
//   sesi masih berjalan              -> BELUM (tidak dihitung sebagai alpa)
//   selain itu                       -> ALPA (MD-02: hanya dari sesi yang benar-benar dibuka dan sudah berakhir)
//
// Hitungan per hari (D-04 pilihan c, PU-11) untuk rekap rapor ada di leaveDays().

// Import relatif: file ini juga dipakai tes E2E (Playwright tidak mengenal alias #lib).
import { isDateString } from "../validation/common";

export type ReportStatus = "HADIR" | "TERLAMBAT" | "IZIN" | "SAKIT" | "DISPENSASI" | "PKL" | "MENUNGGU" | "ALPA" | "BELUM";

/** Status satu siswa di satu sesi seperti di daftar hadir. "BELUM" setelah sesi berakhir berarti tidak hadir. */
export type RosterStatus = "HADIR" | "TERLAMBAT" | "IZIN" | "SAKIT" | "DISPENSASI" | "PKL" | "MENUNGGU_IZIN" | "BELUM";

export type ReportCounts = Record<Exclude<ReportStatus, "BELUM">, number> & {
  /** Hadir lewat scan QR tetapi tidak absen selesai. Keterangan saja, tidak mengubah persentase. */
  tidakSelesai: number;
  /** Kehadiran yang ditandai guru secara manual (MD-01). Sudah termasuk di Hadir/Terlambat. */
  manual: number;
  /** PU-11: hari efektif yang tertutup izin/sakit yang disetujui (untuk rapor). Tidak memengaruhi persentase. */
  hariIzin: number;
  hariSakit: number;
  /** Sesi yang sudah selesai (dasar persentase). Sesi ketika siswa sedang PKL tidak termasuk (D-27). */
  total: number;
  /** Persentase (hadir + terlambat + dispensasi) terhadap total, dibulatkan. `null` jika belum ada sesi. */
  percent: number | null;
};

export type LeaveType = "IZIN" | "SAKIT" | "DISPENSASI" | "PKL";
export type LeaveRecord = {
  studentId: number;
  type: LeaveType;
  status: "PENDING" | "APPROVED" | "REJECTED";
  dateFrom: Date;
  dateTo: Date;
};
export type AttendanceRecord = { status: "HADIR" | "TERLAMBAT"; checkOutAt: Date | null; method: "QR" | "MANUAL" };

/** "YYYY-MM-DD" ditambah n hari. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 1 = Senin ... 7 = Minggu untuk tanggal "YYYY-MM-DD" (sama dengan schedules.day). */
export function weekdayOf(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function emptyCounts(): ReportCounts {
  return {
    HADIR: 0,
    TERLAMBAT: 0,
    IZIN: 0,
    SAKIT: 0,
    DISPENSASI: 0,
    PKL: 0,
    MENUNGGU: 0,
    ALPA: 0,
    tidakSelesai: 0,
    manual: 0,
    hariIzin: 0,
    hariSakit: 0,
    total: 0,
    percent: null,
  };
}

/**
 * Menghitung total dan persentase. Dispensasi dihitung hadir karena siswa sedang menjalankan
 * tugas sekolah (lomba, OSIS, paskibra), sedangkan izin dan sakit tidak. Izin yang masih menunggu ikut
 * dalam total, sehingga persentase tidak berubah saat izin disetujui atau ditolak.
 *
 * D-27: sesi ketika siswa sedang PKL tidak masuk total. Siswa tidak di sekolah karena tugas belajar di tempat PKL,
 * jadi tidak adil dihitung hadir ataupun tidak hadir. Jumlahnya tetap dicatat di kolom PKL.
 */
export function finalize(c: ReportCounts): ReportCounts {
  c.total = c.HADIR + c.TERLAMBAT + c.IZIN + c.SAKIT + c.DISPENSASI + c.MENUNGGU + c.ALPA;
  c.percent = c.total ? Math.round(((c.HADIR + c.TERLAMBAT + c.DISPENSASI) / c.total) * 100) : null;
  return c;
}

const SUMMED = [
  "HADIR",
  "TERLAMBAT",
  "IZIN",
  "SAKIT",
  "DISPENSASI",
  "PKL",
  "MENUNGGU",
  "ALPA",
  "tidakSelesai",
  "manual",
  "hariIzin",
  "hariSakit",
] as const;

export function sumCounts(list: ReportCounts[]) {
  const acc = emptyCounts();
  for (const c of list) {
    for (const k of SUMMED) acc[k] += c[k];
  }
  return finalize(acc);
}

const covers = (l: { dateFrom: Date; dateTo: Date }, day: number) => l.dateFrom.getTime() <= day && l.dateTo.getTime() >= day;

/**
 * Izin/sakit/dispensasi yang berlaku pada tanggal sesi ("YYYY-MM-DD"): yang disetujui lebih dulu,
 * lalu yang masih menunggu. Pengajuan yang ditolak diabaikan.
 */
export function leaveFor<T extends LeaveRecord>(leaves: T[], studentId: number, sessionDate: string) {
  const day = new Date(`${sessionDate}T00:00:00Z`).getTime();
  const mine = leaves.filter((l) => l.studentId === studentId && covers(l, day));
  return mine.find((l) => l.status === "APPROVED") ?? mine.find((l) => l.status === "PENDING");
}

/** Status di daftar hadir. Catatan hadir lebih kuat daripada izin: jika siswa tetap datang, dia tercatat hadir. */
export function rosterStatus(
  attendance: { status: "HADIR" | "TERLAMBAT" } | undefined,
  leave: { type: LeaveType; status: LeaveRecord["status"] } | undefined,
): RosterStatus {
  if (attendance) return attendance.status;
  if (leave?.status === "APPROVED") return leave.type;
  if (leave?.status === "PENDING") return "MENUNGGU_IZIN";
  return "BELUM";
}

/** Status untuk rekap: sama dengan daftar hadir, ditambah ALPA untuk sesi yang sudah berakhir. */
export function statusFor(
  attendance: { status: "HADIR" | "TERLAMBAT" } | undefined,
  leave: { type: LeaveType; status: LeaveRecord["status"] } | undefined,
  sessionOpen: boolean,
): ReportStatus {
  const status = rosterStatus(attendance, leave);
  if (status === "MENUNGGU_IZIN") return "MENUNGGU";
  if (status === "BELUM") return sessionOpen ? "BELUM" : "ALPA";
  return status;
}

/** Hadir lewat QR tetapi tidak absen selesai setelah sesi berakhir. Absen manual tidak punya absen selesai. */
export function isCheckoutMissing(attendance: AttendanceRecord | undefined, sessionOpen: boolean) {
  return !!attendance && attendance.method === "QR" && !attendance.checkOutAt && !sessionOpen;
}

/** Menambahkan satu sesi ke hitungan siswa. */
export function addToCounts(
  c: ReportCounts,
  status: ReportStatus,
  attendance: AttendanceRecord | undefined,
  sessionOpen: boolean,
) {
  if (status !== "BELUM") c[status]++;
  if (isCheckoutMissing(attendance, sessionOpen)) c.tidakSelesai++;
  if (attendance?.method === "MANUAL") c.manual++;
}

/** Bagian riwayat kelas (class_enrollments) yang berada di dalam periode, tanggal inklusif. */
export type Segment = { from: string; to: string };

/** Memotong satu riwayat kelas ke periode [from, to]. `leftAt = null` berarti masih di kelas itu. */
export function clipEnrollment(enrollment: { joinedAt: Date; leftAt: Date | null }, from: string, to: string): Segment {
  const joined = enrollment.joinedAt.toISOString().slice(0, 10);
  const left = enrollment.leftAt ? enrollment.leftAt.toISOString().slice(0, 10) : to;
  return { from: joined > from ? joined : from, to: left < to ? left : to };
}

export const inSegments = (segments: Segment[], date: string) => segments.some((s) => s.from <= date && date <= s.to);

/**
 * Iterasi 4 (rencana bagian 5.3): hitungan satu siswa di satu kelas. Hanya sesi pelajaran kelas itu
 * pada tanggal siswa terdaftar di sana yang dihitung, jadi siswa yang pindah kelas tidak alpa di kelas
 * baru sebelum tanggal masuknya, dan sesi di kelas lamanya tetap terhitung.
 */
export function countClassSessions({
  studentId,
  segments,
  sessions,
  attendanceFor,
  leaves,
}: {
  studentId: number;
  segments: Segment[];
  sessions: { id: number; date: string; open: boolean }[];
  attendanceFor: (sessionId: number) => AttendanceRecord | undefined;
  leaves: LeaveRecord[];
}) {
  const counts = emptyCounts();
  const attendedDates = new Set<string>();
  for (const session of sessions) {
    if (!inSegments(segments, session.date)) continue;
    const attendance = attendanceFor(session.id);
    if (attendance) attendedDates.add(session.date);
    addToCounts(counts, statusFor(attendance, leaveFor(leaves, studentId, session.date), session.open), attendance, session.open);
  }
  return { counts, attendedDates };
}

/**
 * Hari efektif sebuah kelas (PU-11): hari yang ada jadwal pelajarannya dan bukan hari libur, atau
 * hari yang memang ada sesi pelajaran dibuka (misalnya jadwal pengganti).
 */
export type SchoolDays = {
  /** Hari jadwal kelas, 1 = Senin ... 7 = Minggu. Diabaikan jika `periods` diisi. */
  weekdays: Set<number>;
  /**
   * Iterasi 4: hari jadwal per semester, karena jadwal terikat semester. Tanggal di luar semua
   * rentang bukan hari efektif (kecuali ada sesi dibuka).
   */
  periods?: { from: string; to: string; weekdays: Set<number> }[];
  /** Tanggal libur ("YYYY-MM-DD") yang berlaku untuk kelas. */
  holidays: Set<string>;
  /** Tanggal ada sesi pelajaran kelas itu dibuka. */
  sessionDates: Set<string>;
};

export function isSchoolDay(date: string, days: SchoolDays) {
  if (days.sessionDates.has(date)) return true;
  if (days.holidays.has(date)) return false;
  const weekdays = days.periods ? days.periods.find((p) => p.from <= date && date <= p.to)?.weekdays : days.weekdays;
  return !!weekdays?.has(weekdayOf(date));
}

/** Tanggal libur ("YYYY-MM-DD") dari kalender sekolah, dipotong ke periode. */
export function holidayDates(events: { type: string; dateFrom: Date; dateTo: Date }[], from: string, to: string) {
  const dates = new Set<string>();
  for (const e of events) {
    if (e.type !== "LIBUR") continue;
    const start = e.dateFrom.toISOString().slice(0, 10);
    const end = e.dateTo.toISOString().slice(0, 10);
    for (let d = start < from ? from : start; d <= end && d <= to; d = addDays(d, 1)) dates.add(d);
  }
  return dates;
}

/**
 * PU-11 (D-04 pilihan c): jumlah hari izin dan sakit untuk rekap rapor (PS-01). Dihitung dari tanggal
 * pengajuan yang disetujui, hanya pada hari efektif kelas, sampai `to` (pemanggil membatasinya sampai hari
 * ini). Hari ketika siswa tetap hadir di salah satu pelajaran tidak dihitung, sama dengan aturan per sesi.
 * Dispensasi tidak dihitung karena di rapor terhitung hadir, dan PKL tidak dihitung karena bukan izin (D-27).
 */
export function leaveDays(
  leaves: LeaveRecord[],
  studentId: number,
  { from, to, schoolDays, attendedDates }: { from: string; to: string; schoolDays: SchoolDays; attendedDates: Set<string> },
) {
  const byDate = new Map<string, "IZIN" | "SAKIT">();
  for (const l of leaves) {
    if (l.studentId !== studentId || l.status !== "APPROVED" || (l.type !== "IZIN" && l.type !== "SAKIT")) continue;
    const start = l.dateFrom.toISOString().slice(0, 10);
    const end = l.dateTo.toISOString().slice(0, 10);
    for (let d = start < from ? from : start; d <= end && d <= to; d = addDays(d, 1)) {
      if (!byDate.has(d) && isSchoolDay(d, schoolDays) && !attendedDates.has(d)) byDate.set(d, l.type);
    }
  }
  const types = [...byDate.values()];
  return { hariIzin: types.filter((t) => t === "IZIN").length, hariSakit: types.filter((t) => t === "SAKIT").length };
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
  let from = isDateString(dari) ? dari : `${today.slice(0, 7)}-01`;
  let to = isDateString(sampai) ? sampai : today;
  if (from > to) [from, to] = [to, from];
  if (from < addDays(to, -366)) from = addDays(to, -366);
  return { from, to };
}
