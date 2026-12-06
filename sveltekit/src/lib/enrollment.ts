// Aturan riwayat kelas siswa (I4-05 dan I4-06). Fungsi murni tanpa database, diuji di enrollment.test.ts.
// Riwayat kelas: `joinedAt` hari pertama, `leftAt` hari terakhir (inklusif), `null` = masih di kelas itu.
import { enrollmentCovers, isoDate, shiftDate } from "#lib/academic.js";

export type EnrollmentRow = { id: number; classId: number; joinedAt: Date; leftAt: Date | null };

export type MovePlan =
  /** Pada tanggal itu siswa memang sudah di kelas tujuan. */
  | { kind: "same" }
  /** Tanggal mulai sama dengan tanggal masuk kelas sekarang: kelasnya diganti (koreksi salah input). */
  | { kind: "correct"; enrollmentId: number }
  /** Riwayat lama ditutup sehari sebelum `create.joinedAt`, lalu riwayat baru dibuat. */
  | { kind: "move"; close: { id: number; leftAt: string } | null; create: { joinedAt: string; leftAt: string | null } };

const byJoinedAt = (a: EnrollmentRow, b: EnrollmentRow) => a.joinedAt.getTime() - b.joinedAt.getTime();

/**
 * Pindah kelas mulai tanggal "YYYY-MM-DD". Kehadiran sebelum tanggal itu tetap tercatat di kelas lama.
 * - Riwayat yang memuat tanggal itu ditutup sehari sebelumnya. Riwayat baru berakhir pada tanggal akhir
 *   riwayat lama (misalnya akhir tahun ajaran setelah kenaikan kelas), atau terbuka.
 * - Jika tidak ada riwayat pada tanggal itu, riwayat baru berakhir sehari sebelum riwayat berikutnya.
 */
export function planMove(enrollments: EnrollmentRow[], date: string, classId: number): MovePlan {
  const covering = enrollments.find((e) => enrollmentCovers(e, date));
  if (covering) {
    if (covering.classId === classId) return { kind: "same" };
    if (isoDate(covering.joinedAt) === date) return { kind: "correct", enrollmentId: covering.id };
    return {
      kind: "move",
      close: { id: covering.id, leftAt: shiftDate(date, -1) },
      create: { joinedAt: date, leftAt: covering.leftAt ? isoDate(covering.leftAt) : null },
    };
  }
  const next = enrollments.filter((e) => isoDate(e.joinedAt) > date).sort(byJoinedAt)[0];
  return { kind: "move", close: null, create: { joinedAt: date, leftAt: next ? shiftDate(isoDate(next.joinedAt), -1) : null } };
}

/**
 * Keluar, pindah sekolah, atau lulus dengan hari terakhir "YYYY-MM-DD": riwayat yang memuat tanggal itu
 * ditutup pada tanggal itu, dan riwayat yang dimulai sesudahnya (misalnya hasil kenaikan kelas) dihapus.
 */
export function planExit(enrollments: EnrollmentRow[], lastDay: string) {
  const covering = enrollments.find((e) => enrollmentCovers(e, lastDay));
  return {
    close:
      covering && (covering.leftAt === null || isoDate(covering.leftAt) > lastDay) ? { id: covering.id, leftAt: lastDay } : null,
    removeIds: enrollments.filter((e) => isoDate(e.joinedAt) > lastDay).map((e) => e.id),
  };
}

/**
 * Tanggal masuk kelas untuk siswa baru: hari ini, atau awal tahun ajaran jika tahun ajaran kelas itu
 * belum dimulai. `null` jika tahun ajarannya sudah selesai.
 */
export function joinDateFor(year: { startDate: Date; endDate: Date }, today: string) {
  const start = isoDate(year.startDate);
  if (isoDate(year.endDate) < today) return null;
  return start > today ? start : today;
}
