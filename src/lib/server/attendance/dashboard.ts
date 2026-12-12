// Data kehadiran hari ini (FR-15, MG-13), dari src/lib/attendance/dashboard.ts. Dipakai beranda guru dan
// dashboard Admin TU. Pemanggil wajib sudah memanggil requireRole.
import { count, EmptyFilter } from "drizzle-orm";
import { dbDate, enrolledOn } from "#lib/academic.js";
import { leaveFor, rosterStatus, type RosterStatus } from "#lib/attendance/report-rules.js";
import { isSessionOpen } from "#lib/attendance/rules.js";
import {
  SESSION_SOURCE_WITH,
  classLabel,
  includesClass,
  sessionClasses,
  sessionKind,
  sessionTitle,
  type SessionKind,
} from "#lib/attendance/source.js";
import { db } from "../db.js";
import { enrollmentCoversSql } from "../queries/academic.js";
import { classEnrollments } from "../schema.js";
import { schoolNow } from "../school-time.js";

export type SessionOverview = {
  id: number;
  subject: string;
  className: string;
  isEvent: boolean;
  /** KBM, KEGIATAN, atau HARIAN (absen harian wali kelas, D-28). */
  kind: SessionKind;
  teacherName: string;
  openedAt: Date;
  expiresAt: Date;
  open: boolean;
  totalStudents: number;
  hadir: number;
  terlambat: number;
  /** PU-07: tidak absen karena izin/sakit yang disetujui. */
  izin: number;
  /** Tidak absen karena dispensasi (dihitung hadir di rekap). */
  dispensasi: number;
  /** D-27: sedang PKL (tidak dihitung hadir maupun tidak hadir). */
  pkl: number;
  /** Tidak absen dan izinnya masih menunggu konfirmasi wali kelas. */
  menungguIzin: number;
  /** Sudah absen selesai. */
  sudahSelesai: number;
  /** Hadir lewat QR tetapi tidak absen selesai sampai sesi berakhir. */
  tidakSelesai: number;
};

/**
 * Ringkasan semua sesi hari ini, atau hanya sesi milik satu guru. Aplikasi lama menerima `where` Prisma apa
 * saja; pemakainya hanya dua (semua sesi dan `{ teacherId }`), jadi di sini parameternya dibuat khusus.
 */
export async function getTodayOverview({ teacherId }: { teacherId?: number } = {}) {
  const now = new Date();
  const today = schoolNow().date;

  const sessions = await db.query.attendanceSessions.findMany({
    // Kolom Date tidak bisa dibandingkan langsung (`sessionDate: tanggal`) seperti di Prisma: tipe filter Drizzle
    // hanya menerima nilai langsung untuk teks, angka, dan boolean, jadi ditulis `{ eq: tanggal }`.
    where: { teacherId: teacherId ?? EmptyFilter, sessionDate: { eq: dbDate(today) } },
    orderBy: { openedAt: "desc" },
    with: {
      ...SESSION_SOURCE_WITH,
      teacher: { columns: { name: true } },
      attendances: { columns: { studentId: true, status: true, checkOutAt: true, method: true } },
    },
  });

  // Izin/sakit/dispensasi hari ini (disetujui atau menunggu) dari siswa yang terdaftar di kelas hari ini,
  // untuk dihitung per sesi dengan aturan yang sama seperti daftar hadir.
  const leaves = sessions.length
    ? (
        await db.query.leaveRequests.findMany({
          where: {
            status: { in: ["APPROVED", "PENDING"] },
            dateFrom: { lte: dbDate(today) },
            dateTo: { gte: dbDate(today) },
            student: { enrollments: enrolledOn(today) },
          },
          columns: { studentId: true, type: true, status: true, dateFrom: true, dateTo: true },
          with: {
            student: { columns: {}, with: { enrollments: { where: enrolledOn(today), columns: { classId: true }, limit: 1 } } },
          },
        })
      ).map(({ student, ...l }) => ({ ...l, classId: student.enrollments[0]?.classId ?? 0 }))
    : [];

  // Jumlah siswa per kelas hari ini, dari riwayat kelas yang memuat hari ini. Prisma `groupBy` + `_count`
  // menjadi query builder dengan `.groupBy()` dan `count()`.
  const classCounts = await db
    .select({ classId: classEnrollments.classId, count: count() })
    .from(classEnrollments)
    .where(enrollmentCoversSql(today))
    .groupBy(classEnrollments.classId);
  const studentsInClass = new Map(classCounts.map((c) => [c.classId, c.count]));
  const allStudents = classCounts.reduce((n, c) => n + c.count, 0);

  const overview: SessionOverview[] = sessions.map((s) => {
    const open = isSessionOpen(s, now);
    const classes = sessionClasses(s);
    // Siswa peserta sesi yang tidak absen tetapi punya izin hari ini. Catatan hadir lebih kuat daripada izin.
    const attended = new Set(s.attendances.map((a) => a.studentId));
    const onLeave = new Set(
      leaves.filter((l) => !attended.has(l.studentId) && includesClass(classes, l.classId)).map((l) => l.studentId),
    );
    const leaveStatuses = [...onLeave].map((id) => rosterStatus(undefined, leaveFor(leaves, id, today)));
    const countLeave = (...statuses: RosterStatus[]) => leaveStatuses.filter((st) => statuses.includes(st)).length;
    return {
      id: s.id,
      subject: sessionTitle(s),
      className: classLabel(classes),
      isEvent: !!s.event,
      kind: sessionKind(s),
      teacherName: s.teacher.name,
      openedAt: s.openedAt,
      expiresAt: s.expiresAt,
      open,
      totalStudents: classes === null ? allStudents : classes.reduce((n, c) => n + (studentsInClass.get(c.id) ?? 0), 0),
      hadir: s.attendances.filter((a) => a.status === "HADIR").length,
      terlambat: s.attendances.filter((a) => a.status === "TERLAMBAT").length,
      izin: countLeave("IZIN", "SAKIT"),
      dispensasi: countLeave("DISPENSASI"),
      pkl: countLeave("PKL"),
      menungguIzin: countLeave("MENUNGGU_IZIN"),
      sudahSelesai: s.attendances.filter((a) => a.checkOutAt).length,
      tidakSelesai: open ? 0 : s.attendances.filter((a) => a.method === "QR" && !a.checkOutAt).length,
    };
  });

  // D-20: jumlah kehadiran hanya dari sesi pelajaran, sama dengan laporan. Sesi kegiatan (class meeting, upacara)
  // dan absen harian (D-28) tetap ada di `sessions` dan dihitung sebagai sesi yang sedang berjalan, tetapi tidak ikut
  // dijumlahkan.
  const lessons = overview.filter((s) => s.kind === "KBM");
  const sum = (
    key: keyof Pick<
      SessionOverview,
      "hadir" | "terlambat" | "izin" | "dispensasi" | "pkl" | "menungguIzin" | "sudahSelesai" | "tidakSelesai"
    >,
  ) => lessons.reduce((n, s) => n + s[key], 0);

  return {
    sessions: overview,
    totals: {
      activeSessions: overview.filter((s) => s.open).length,
      sessions: lessons.length,
      eventSessions: overview.filter((s) => s.kind === "KEGIATAN").length,
      dailySessions: overview.filter((s) => s.kind === "HARIAN").length,
      hadir: sum("hadir"),
      terlambat: sum("terlambat"),
      izin: sum("izin"),
      dispensasi: sum("dispensasi"),
      pkl: sum("pkl"),
      menungguIzin: sum("menungguIzin"),
      sudahSelesai: sum("sudahSelesai"),
      tidakSelesai: sum("tidakSelesai"),
    },
  };
}
