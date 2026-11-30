// Sumber sesi absensi (MD-09): jadwal pelajaran (KBM) atau kegiatan sekolah.
// Fungsi di sini murni (tanpa database) agar mudah diuji.
import { dateToTime } from "@/lib/schedule-time";

export type SessionSource = {
  schedule: { className: string; subject: string; startTime: Date; endTime: Date } | null;
  event: { name: string; classNames: string[]; startTime: Date | null; endTime: Date | null } | null;
};

/** Include Prisma yang dibutuhkan fungsi-fungsi di file ini. */
export const SESSION_SOURCE_INCLUDE = { schedule: true, event: true } as const;

/** Kelas peserta sesi. `null` berarti semua kelas. */
export function sessionClasses(s: SessionSource): string[] | null {
  if (s.schedule) return [s.schedule.className];
  const classes = s.event?.classNames ?? [];
  return classes.length ? classes : null;
}

/** Kelas yang terdampak kegiatan. Daftar kosong berarti semua kelas. */
export function eventAffects(event: { classNames: string[] }, className: string) {
  return event.classNames.length === 0 || event.classNames.includes(className);
}

export function includesClass(classes: string[] | null, className: string) {
  return classes === null || classes.includes(className);
}

export function classLabel(classes: string[] | null) {
  return classes === null ? "Semua kelas" : classes.join(", ");
}

/** Nama pelajaran atau nama kegiatan. */
export function sessionTitle(s: SessionSource) {
  if (s.schedule) return s.schedule.subject;
  return `Kegiatan: ${s.event?.name ?? "-"}`;
}

/** Judul lengkap, misalnya "Pemrograman Web · XI RPL 1" atau "Kegiatan: Class Meeting · Semua kelas". */
export function sessionHeading(s: SessionSource) {
  return `${sessionTitle(s)} · ${classLabel(sessionClasses(s))}`;
}

/** Jam mulai dan selesai ("07:00") dari jadwal atau kegiatan. */
export function sessionHours(s: SessionSource) {
  const start = s.schedule?.startTime ?? s.event?.startTime;
  const end = s.schedule?.endTime ?? s.event?.endTime;
  if (!start || !end) throw new Error("Sesi tidak memiliki jam mulai/selesai.");
  return { start: dateToTime(start), end: dateToTime(end) };
}

/** Filter Prisma untuk siswa peserta sesi. */
export function studentClassFilter(classes: string[] | null) {
  return classes === null ? {} : { className: { in: classes } };
}
