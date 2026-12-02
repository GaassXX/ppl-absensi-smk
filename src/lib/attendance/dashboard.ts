// Data dashboard kehadiran hari ini (FR-15). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { isSessionOpen, todayRange } from "./server";
import { classLabel, sessionClasses, sessionTitle } from "./source";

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
  /** Sudah absen selesai. */
  sudahSelesai: number;
  /** Hadir lewat QR tetapi tidak absen selesai sampai sesi berakhir. */
  tidakSelesai: number;
};

/** Ringkasan semua sesi hari ini; `where` untuk membatasi, misalnya hanya sesi milik satu guru. */
export async function getTodayOverview(where: Prisma.AttendanceSessionWhereInput = {}) {
  const { start, end } = todayRange();
  const now = new Date();

  const sessions = await prisma.attendanceSession.findMany({
    where: { ...where, openedAt: { gte: start, lt: end } },
    orderBy: { openedAt: "desc" },
    include: {
      schedule: true,
      event: true,
      teacher: { select: { name: true } },
      attendances: { select: { status: true, checkOutAt: true, method: true } },
    },
  });

  const classCounts = await prisma.student.groupBy({
    by: ["className"],
    where: { user: { isActive: true } },
    _count: { _all: true },
  });
  const studentsInClass = new Map(classCounts.map((c) => [c.className, c._count._all]));
  const allStudents = classCounts.reduce((n, c) => n + c._count._all, 0);

  const overview: SessionOverview[] = sessions.map((s) => {
    const open = isSessionOpen(s, now);
    const classes = sessionClasses(s);
    return {
      id: s.id,
      subject: sessionTitle(s),
      className: classLabel(classes),
      isEvent: !!s.event,
      teacherName: s.teacher.name,
      openedAt: s.openedAt,
      expiresAt: s.expiresAt,
      open,
      totalStudents: classes === null ? allStudents : classes.reduce((n, c) => n + (studentsInClass.get(c) ?? 0), 0),
      hadir: s.attendances.filter((a) => a.status === "HADIR").length,
      terlambat: s.attendances.filter((a) => a.status === "TERLAMBAT").length,
      sudahSelesai: s.attendances.filter((a) => a.checkOutAt).length,
      tidakSelesai: open ? 0 : s.attendances.filter((a) => a.method === "QR" && !a.checkOutAt).length,
    };
  });

  const sum = (key: keyof Pick<SessionOverview, "hadir" | "terlambat" | "sudahSelesai" | "tidakSelesai">) =>
    overview.reduce((n, s) => n + s[key], 0);

  return {
    sessions: overview,
    totals: {
      activeSessions: overview.filter((s) => s.open).length,
      sessions: overview.length,
      hadir: sum("hadir"),
      terlambat: sum("terlambat"),
      sudahSelesai: sum("sudahSelesai"),
      tidakSelesai: sum("tidakSelesai"),
    },
  };
}
