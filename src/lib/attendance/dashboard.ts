// Data dashboard kehadiran hari ini (FR-15). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { enrolledOn } from "@/lib/academic";
import { dateOnly, isSessionOpen, schoolNow } from "./server";
import { leaveFor, rosterStatus, type RosterStatus } from "./report-rules";
import { SESSION_SOURCE_INCLUDE, classLabel, includesClass, sessionClasses, sessionTitle } from "./source";

export type SessionOverview = {
  id: number;
  subject: string;
  className: string;
  isEvent: boolean;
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
  /** Tidak absen dan izinnya masih menunggu konfirmasi wali kelas. */
  menungguIzin: number;
  /** Sudah absen selesai. */
  sudahSelesai: number;
  /** Hadir lewat QR tetapi tidak absen selesai sampai sesi berakhir. */
  tidakSelesai: number;
};

/** Ringkasan semua sesi hari ini; `where` untuk membatasi, misalnya hanya sesi milik satu guru. */
export async function getTodayOverview(where: Prisma.AttendanceSessionWhereInput = {}) {
  const now = new Date();
  const today = schoolNow().date;

  const sessions = await prisma.attendanceSession.findMany({
    where: { ...where, sessionDate: dateOnly(today) },
    orderBy: { openedAt: "desc" },
    include: {
      ...SESSION_SOURCE_INCLUDE,
      teacher: { select: { name: true } },
      attendances: { select: { studentId: true, status: true, checkOutAt: true, method: true } },
    },
  });

  // Izin/sakit/dispensasi hari ini (disetujui atau menunggu) dari siswa yang terdaftar di kelas hari ini,
  // untuk dihitung per sesi dengan aturan yang sama seperti daftar hadir.
  const leaves = sessions.length
    ? (
        await prisma.leaveRequest.findMany({
          where: {
            status: { in: ["APPROVED", "PENDING"] },
            dateFrom: { lte: dateOnly(today) },
            dateTo: { gte: dateOnly(today) },
            student: { enrollments: { some: enrolledOn(today) } },
          },
          select: {
            studentId: true,
            type: true,
            status: true,
            dateFrom: true,
            dateTo: true,
            student: { select: { enrollments: { where: enrolledOn(today), select: { classId: true }, take: 1 } } },
          },
        })
      ).map(({ student, ...l }) => ({ ...l, classId: student.enrollments[0]?.classId ?? 0 }))
    : [];

  // Jumlah siswa per kelas hari ini, dari riwayat kelas yang memuat hari ini.
  const classCounts = await prisma.classEnrollment.groupBy({
    by: ["classId"],
    where: enrolledOn(today),
    _count: { _all: true },
  });
  const studentsInClass = new Map(classCounts.map((c) => [c.classId, c._count._all]));
  const allStudents = classCounts.reduce((n, c) => n + c._count._all, 0);

  const overview: SessionOverview[] = sessions.map((s) => {
    const open = isSessionOpen(s, now);
    const classes = sessionClasses(s);
    // Siswa peserta sesi yang tidak absen tetapi punya izin hari ini. Catatan hadir lebih kuat daripada izin.
    const attended = new Set(s.attendances.map((a) => a.studentId));
    const onLeave = new Set(leaves.filter((l) => !attended.has(l.studentId) && includesClass(classes, l.classId)).map((l) => l.studentId));
    const leaveStatuses = [...onLeave].map((id) => rosterStatus(undefined, leaveFor(leaves, id, today)));
    const countLeave = (...statuses: RosterStatus[]) => leaveStatuses.filter((st) => statuses.includes(st)).length;
    return {
      id: s.id,
      subject: sessionTitle(s),
      className: classLabel(classes),
      isEvent: !!s.event,
      teacherName: s.teacher.name,
      openedAt: s.openedAt,
      expiresAt: s.expiresAt,
      open,
      totalStudents: classes === null ? allStudents : classes.reduce((n, c) => n + (studentsInClass.get(c.id) ?? 0), 0),
      hadir: s.attendances.filter((a) => a.status === "HADIR").length,
      terlambat: s.attendances.filter((a) => a.status === "TERLAMBAT").length,
      izin: countLeave("IZIN", "SAKIT"),
      dispensasi: countLeave("DISPENSASI"),
      menungguIzin: countLeave("MENUNGGU_IZIN"),
      sudahSelesai: s.attendances.filter((a) => a.checkOutAt).length,
      tidakSelesai: open ? 0 : s.attendances.filter((a) => a.method === "QR" && !a.checkOutAt).length,
    };
  });

  const sum = (key: keyof Pick<SessionOverview, "hadir" | "terlambat" | "izin" | "dispensasi" | "menungguIzin" | "sudahSelesai" | "tidakSelesai">) =>
    overview.reduce((n, s) => n + s[key], 0);

  return {
    sessions: overview,
    totals: {
      activeSessions: overview.filter((s) => s.open).length,
      sessions: overview.length,
      hadir: sum("hadir"),
      terlambat: sum("terlambat"),
      izin: sum("izin"),
      dispensasi: sum("dispensasi"),
      menungguIzin: sum("menungguIzin"),
      sudahSelesai: sum("sudahSelesai"),
      tidakSelesai: sum("tidakSelesai"),
    },
  };
}
