// Sumber sesi absensi (MD-09): jadwal pelajaran (KBM), kegiatan sekolah, atau kelas untuk absen harian wali kelas
// (D-28).
// Fungsi di sini murni (tanpa database) agar mudah diuji.
//
// Iterasi 4: kelas adalah tabel (`classes`), dan peserta sesi adalah siswa yang riwayat kelasnya
// (`class_enrollments`) memuat tanggal sesi, bukan kelas siswa saat ini.
import { enrolledOn } from "#lib/academic.js";
import { dateToTime } from "#lib/schedule-time.js";

export type ClassRef = { id: number; name: string };

export type SessionSource = {
  schedule: { class: ClassRef; subject: { name: string }; startTime: Date; endTime: Date } | null;
  event: { name: string; classes: { class: ClassRef }[]; startTime: Date | null; endTime: Date | null } | null;
  /** D-28: kelas absen harian. Jamnya di `startTime` dan `endTime` sesi itu sendiri. */
  dailyClass: ClassRef | null;
  startTime: Date | null;
  endTime: Date | null;
};

export type SessionKind = "KBM" | "KEGIATAN" | "HARIAN";

export function sessionKind(s: Pick<SessionSource, "schedule" | "event">): SessionKind {
  return s.schedule ? "KBM" : s.event ? "KEGIATAN" : "HARIAN";
}

// Bagian `with` relational query Drizzle (MG-13), pengganti `include` Prisma. Tanpa `columns`, semua kolom
// tabelnya ikut terbaca, sama dengan `include`; `columns: {}` berarti hanya relasinya.
const CLASS_REF = { columns: { id: true, name: true } } as const;

/** `with` untuk jadwal beserta kelas dan mapelnya. */
export const SCHEDULE_SOURCE_WITH = { class: CLASS_REF, subject: { columns: { name: true } } } as const;

/** `with` untuk kegiatan beserta kelas yang terdampak, urut nama kelas. */
export const EVENT_SOURCE_WITH = {
  classes: { columns: {}, with: { class: CLASS_REF }, orderBy: { class: { name: "asc" } } },
} as const;

/** `with` yang dibutuhkan fungsi-fungsi di file ini. */
export const SESSION_SOURCE_WITH = {
  schedule: { with: SCHEDULE_SOURCE_WITH },
  event: { with: EVENT_SOURCE_WITH },
  dailyClass: CLASS_REF,
} as const;

/** Kelas peserta sesi. `null` berarti semua kelas. */
export function sessionClasses(s: SessionSource): ClassRef[] | null {
  if (s.schedule) return [s.schedule.class];
  if (s.dailyClass) return [s.dailyClass];
  const classes = s.event?.classes.map((c) => c.class) ?? [];
  return classes.length ? classes : null;
}

/** Kelas yang terdampak kegiatan. Daftar kosong berarti semua kelas. */
export function eventAffects(event: { classes: { class: { id: number } }[] }, classId: number) {
  return event.classes.length === 0 || event.classes.some((c) => c.class.id === classId);
}

export function includesClass(classes: { id: number }[] | null, classId: number) {
  return classes === null || classes.some((c) => c.id === classId);
}

export function classLabel(classes: { name: string }[] | null) {
  return classes === null ? "Semua kelas" : classes.map((c) => c.name).join(", ");
}

/** Nama pelajaran, nama kegiatan, atau "Absen harian". */
export function sessionTitle(s: SessionSource) {
  if (s.schedule) return s.schedule.subject.name;
  if (s.dailyClass) return "Absen harian";
  return `Kegiatan: ${s.event?.name ?? "-"}`;
}

/** Judul lengkap, misalnya "Pemrograman Web · XI RPL 1" atau "Kegiatan: Class Meeting · Semua kelas". */
export function sessionHeading(s: SessionSource) {
  return `${sessionTitle(s)} · ${classLabel(sessionClasses(s))}`;
}

/** Jam mulai dan selesai ("07:00") dari jadwal, kegiatan, atau jam masuk dan pulang absen harian. */
export function sessionHours(s: SessionSource) {
  const start = s.schedule?.startTime ?? s.event?.startTime ?? s.startTime;
  const end = s.schedule?.endTime ?? s.event?.endTime ?? s.endTime;
  if (!start || !end) throw new Error("Sesi tidak memiliki jam mulai/selesai.");
  return { start: dateToTime(start), end: dateToTime(end) };
}

/**
 * Filter Drizzle untuk siswa peserta sesi pada tanggal "YYYY-MM-DD": terdaftar di salah satu kelas
 * peserta pada tanggal itu. `classes = null` berarti semua kelas (semua siswa yang terdaftar).
 * Filter relasi `enrollments: {...}` berarti "punya riwayat kelas yang cocok" (`some` di Prisma).
 */
export function participantWhere(classes: { id: number }[] | null, date: string) {
  return {
    enrollments: { ...enrolledOn(date), ...(classes !== null && { classId: { in: classes.map((c) => c.id) } }) },
  };
}
