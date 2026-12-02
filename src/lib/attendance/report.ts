// Rekap kehadiran per periode (FR-14, FR-16). Satu sumber perhitungan untuk laporan admin,
// ekspor Excel, halaman orang tua, wali kelas, dan Guru BK, agar angkanya selalu sama.
// Aturan perhitungan ada di report-rules.ts.
//
// Rekap hanya menghitung sesi pelajaran (KBM). Sesi kegiatan sekolah (MD-09) dicatat terpisah
// supaya rekap mata pelajaran tidak tercampur.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";
import { zonedParts, zonedToUtc } from "@/lib/time";
import { isSessionOpen } from "./server";
import {
  addDays,
  addToCounts,
  emptyCounts,
  finalize,
  isCheckoutMissing,
  leaveFor,
  needsAttention,
  statusFor,
  sumCounts,
  type AttentionThresholds,
} from "./report-rules";
import { eventAffects, sessionClasses, includesClass } from "./source";

export { addDays, parsePeriod } from "./report-rules";
export type { ReportCounts, ReportStatus } from "./report-rules";

/** Rentang tanggal lokal (inklusif) menjadi rentang UTC [start, end). */
function utcRange(from: string, to: string) {
  return { start: zonedToUtc(from, "00:00", config.timezone), end: zonedToUtc(addDays(to, 1), "00:00", config.timezone) };
}

/** Filter izin/sakit/dispensasi yang disetujui dan beririsan dengan periode. */
function approvedLeaveWhere(studentIds: number[], from: string, to: string): Prisma.LeaveRequestWhereInput {
  return {
    studentId: { in: studentIds },
    status: "APPROVED",
    dateFrom: { lte: new Date(`${to}T00:00:00Z`) },
    dateTo: { gte: new Date(`${from}T00:00:00Z`) },
  };
}

/**
 * Hitungan per siswa untuk sekumpulan kelas (`null` = semua kelas). Setiap siswa hanya dihitung
 * terhadap sesi pelajaran kelasnya sendiri.
 */
async function buildClassRows(classNames: string[] | null, from: string, to: string) {
  const { start, end } = utcRange(from, to);
  const now = new Date();
  const classFilter = classNames === null ? {} : { className: { in: classNames } };

  const [sessions, students] = await Promise.all([
    prisma.attendanceSession.findMany({
      where: {
        scheduleId: { not: null },
        ...(classNames && { schedule: { className: { in: classNames } } }),
        openedAt: { gte: start, lt: end },
      },
      orderBy: { openedAt: "asc" },
      select: { id: true, openedAt: true, status: true, expiresAt: true, schedule: { select: { className: true } } },
    }),
    prisma.student.findMany({
      where: { ...classFilter, user: { isActive: true } },
      orderBy: [{ className: "asc" }, { name: "asc" }],
      select: { id: true, nis: true, name: true, className: true },
    }),
  ]);
  const studentIds = students.map((s) => s.id);

  const [attendances, leaves] = await Promise.all([
    prisma.attendance.findMany({
      where: { sessionId: { in: sessions.map((s) => s.id) }, studentId: { in: studentIds } },
      select: { sessionId: true, studentId: true, status: true, checkOutAt: true, method: true },
    }),
    prisma.leaveRequest.findMany({
      where: approvedLeaveWhere(studentIds, from, to),
      select: { studentId: true, type: true, dateFrom: true, dateTo: true },
    }),
  ]);
  const attendanceByKey = new Map(attendances.map((a) => [`${a.sessionId}:${a.studentId}`, a]));

  const sessionsByClass = new Map<string, { id: number; date: string; open: boolean }[]>();
  for (const s of sessions) {
    const list = sessionsByClass.get(s.schedule!.className) ?? [];
    list.push({ id: s.id, date: zonedParts(s.openedAt, config.timezone).date, open: isSessionOpen(s, now) });
    sessionsByClass.set(s.schedule!.className, list);
  }

  const rows = students.map((student) => {
    const counts = emptyCounts();
    for (const session of sessionsByClass.get(student.className) ?? []) {
      const attendance = attendanceByKey.get(`${session.id}:${student.id}`);
      const status = statusFor(attendance, leaveFor(leaves, student.id, session.date), session.open);
      addToCounts(counts, status, attendance, session.open);
    }
    return { ...student, counts: finalize(counts) };
  });

  return { rows, sessionCount: sessions.length, sessionsByClass };
}

/** Rekap satu kelas: jumlah status per siswa dalam rentang tanggal. */
export async function getClassReport(className: string, from: string, to: string) {
  const { rows, sessionCount } = await buildClassRows([className], from, to);
  return { className, from, to, sessionCount, rows, totals: sumCounts(rows.map((r) => r.counts)) };
}

/**
 * MD-08: siswa yang alpa atau terlambat mencapai batas dalam periode, diurutkan dari yang
 * paling banyak alpa. `classNames = null` untuk semua kelas.
 */
export async function getAttentionList(classNames: string[] | null, from: string, to: string, thresholds: AttentionThresholds) {
  const { rows } = await buildClassRows(classNames, from, to);
  return rows
    .map((r) => ({ ...r, reasons: needsAttention(r.counts, thresholds) }))
    .filter((r) => r.reasons.length > 0)
    .sort((a, b) => b.counts.ALPA - a.counts.ALPA || b.counts.TERLAMBAT - a.counts.TERLAMBAT || a.name.localeCompare(b.name));
}

/** Kegiatan dan hari libur pada kalender sekolah yang beririsan dengan periode (MD-07). */
export async function getCalendarEvents(from: string, to: string, className?: string) {
  const events = await prisma.schoolEvent.findMany({
    where: { dateFrom: { lte: new Date(`${to}T00:00:00Z`) }, dateTo: { gte: new Date(`${from}T00:00:00Z`) } },
    orderBy: [{ dateFrom: "desc" }, { id: "desc" }],
    select: { id: true, name: true, type: true, dateFrom: true, dateTo: true, classNames: true },
  });
  return className ? events.filter((e) => eventAffects(e, className)) : events;
}

/** Riwayat satu siswa per sesi dalam rentang tanggal (untuk orang tua, wali kelas, BK, dan detail laporan). */
export async function getStudentReport(studentId: number, from: string, to: string) {
  const { start, end } = utcRange(from, to);
  const now = new Date();

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, nis: true, name: true, className: true },
  });
  if (!student) return null;

  const sessionInclude = {
    schedule: { select: { subject: true, className: true, startTime: true, endTime: true } },
    event: { select: { name: true, classNames: true, startTime: true, endTime: true } },
    teacher: { select: { name: true } },
    attendances: {
      where: { studentId },
      select: { status: true, checkInAt: true, checkOutAt: true, method: true, manualReason: true },
    },
  } satisfies Prisma.AttendanceSessionInclude;

  // Sesi kelas siswa saat ini, ditambah sesi lain yang memang ia hadiri (misalnya sebelum pindah kelas).
  const [sessions, eventSessions, leaves, calendar] = await Promise.all([
    prisma.attendanceSession.findMany({
      where: {
        openedAt: { gte: start, lt: end },
        scheduleId: { not: null },
        OR: [{ schedule: { className: student.className } }, { attendances: { some: { studentId } } }],
      },
      orderBy: { openedAt: "desc" },
      include: sessionInclude,
    }),
    prisma.attendanceSession.findMany({
      where: { openedAt: { gte: start, lt: end }, eventId: { not: null } },
      orderBy: { openedAt: "desc" },
      include: sessionInclude,
    }),
    prisma.leaveRequest.findMany({
      where: { studentId, dateFrom: { lte: new Date(`${to}T00:00:00Z`) }, dateTo: { gte: new Date(`${from}T00:00:00Z`) } },
      orderBy: { dateFrom: "desc" },
    }),
    getCalendarEvents(from, to, student.className),
  ]);
  const approved = leaves.filter((l) => l.status === "APPROVED");

  const toItem = (s: (typeof sessions)[number], counts: ReturnType<typeof emptyCounts>) => {
    const attendance = s.attendances[0];
    const open = isSessionOpen(s, now);
    const status = statusFor(attendance, leaveFor(approved, studentId, zonedParts(s.openedAt, config.timezone).date), open);
    addToCounts(counts, status, attendance, open);
    return {
      sessionId: s.id,
      kind: s.event ? ("KEGIATAN" as const) : ("KBM" as const),
      openedAt: s.openedAt,
      subject: s.schedule?.subject ?? s.event?.name ?? "-",
      teacherName: s.teacher.name,
      status,
      checkInAt: attendance?.checkInAt ?? null,
      checkOutAt: attendance?.checkOutAt ?? null,
      checkoutMissing: isCheckoutMissing(attendance, open),
      manualReason: attendance?.method === "MANUAL" ? attendance.manualReason : null,
    };
  };

  const counts = emptyCounts();
  const items = sessions.map((s) => toItem(s, counts));
  // Kehadiran kegiatan sekolah dicatat terpisah dan tidak memengaruhi rekap KBM.
  const eventCounts = emptyCounts();
  const eventItems = eventSessions
    .filter((s) => s.attendances.length > 0 || includesClass(sessionClasses(s), student.className))
    .map((s) => toItem(s, eventCounts));

  return { student, from, to, items, eventItems, leaves, calendar, counts: finalize(counts), eventCounts: finalize(eventCounts) };
}
