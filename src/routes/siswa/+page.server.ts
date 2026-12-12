// Beranda siswa (FR-11, PU-04, PU-08, MG-13), dari src/app/siswa/page.tsx: pelajaran dan kegiatan hari ini
// beserta status kehadirannya, izin hari ini, dan batas jam tepat waktu. Jam diformat di server (zona waktu sekolah).
import { dbDate } from "#lib/academic.js";
import { LEAVE_TYPE_LABEL } from "#lib/attendance/labels.js";
import { leaveFor, rosterStatus } from "#lib/attendance/report-rules.js";
import { isSessionOpen } from "#lib/attendance/rules.js";
import {
  SCHEDULE_SOURCE_WITH,
  SESSION_SOURCE_WITH,
  includesClass,
  sessionClasses,
  sessionHours,
} from "#lib/attendance/source.js";
import { config } from "#lib/server/config.js";
import { dateToTime } from "#lib/schedule-time.js";
import { getEventsOn } from "#lib/server/attendance/calendar.js";
import { lessonTimes } from "#lib/server/attendance/session.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { found } from "#lib/server/params.js";
import { getSessionRules } from "#lib/server/settings.js";
import { getStudentClassOn } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { formatDate, formatTime } from "#lib/time.js";
import type { PageServerLoad } from "./$types";

type AttendanceRow = { status: "HADIR" | "TERLAMBAT"; method: "QR" | "MANUAL"; checkInAt: Date | null };

/**
 * PU-04: jam batas tepat waktu, agar siswa tahu kapan harus absen dan kenapa tercatat Terlambat.
 * Batasnya dihitung dari jam mulai pelajaran, atau dari jam sesi dibuka jika guru membukanya setelah pelajaran
 * dimulai (D-24), sama dengan aturan saat absen disimpan.
 */
function onTimeNote(
  times: ReturnType<typeof lessonTimes>,
  attendance: AttendanceRow | undefined,
  open: boolean,
  startName = "pelajaran dimulai",
) {
  const tz = config.timezone;
  const until = formatTime(times.onTimeUntil, tz, { seconds: true });
  if (!attendance) return open ? { kind: "hint" as const, until } : null;
  // Status dari absen manual ditentukan guru, jadi batas jam tidak berlaku.
  if (attendance.status !== "TERLAMBAT" || attendance.method === "MANUAL" || !attendance.checkInAt) return null;
  return {
    kind: "late" as const,
    until,
    checkIn: formatTime(attendance.checkInAt, tz, { seconds: true }),
    lateFrom: formatTime(times.lateFrom, tz, { seconds: true }),
    lateFromOpened: times.lateFrom > times.start,
    startName,
    lateAfterMinutes: config.lateAfterMinutes,
  };
}

/** Jam masuk dan absen kedua: "Masuk 07:02 · Selesai 08:40" (absen harian: "Pagi 06:55 · Pulang 15:20"), atau kapan
 * absen kedua dibuka. */
function checkoutLine(
  attendance: { method: string; checkInAt: Date | null; checkOutAt: Date | null } | undefined,
  open: boolean,
  opensAt: () => Date,
  daily: boolean,
) {
  if (!attendance) return null;
  const tz = config.timezone;
  const [start, done, name] = daily ? ["Pagi", "Pulang", "Absen pulang"] : ["Masuk", "Selesai", "Absen selesai"];
  return `${start} ${formatTime(attendance.checkInAt!, tz)}${
    attendance.method === "MANUAL"
      ? " · dicatat manual oleh guru"
      : attendance.checkOutAt
        ? ` · ${done} ${formatTime(attendance.checkOutAt, tz)}`
        : open
          ? ` · ${name} mulai ${formatTime(opensAt(), tz)}`
          : ` · Tidak ${name.toLowerCase()}`
  }`;
}

export const load: PageServerLoad = async ({ locals }) => {
  const user = requireRole(locals, "STUDENT");
  const student = found(await db.query.students.findFirst({ where: { userId: user.id }, columns: { id: true } }));
  const now = schoolNow();
  const sessionDate = dbDate(now.date);
  const tz = config.timezone;
  // Iterasi 4: kelas siswa hari ini dari riwayat kelas.
  const cls = await getStudentClassOn(student.id, now.date);

  const [allEvents, eventSessions, leaves, checkoutRules, dailySession] = await Promise.all([
    getEventsOn(now.date, cls?.id),
    db.query.attendanceSessions.findMany({
      where: { eventId: { isNotNull: true }, sessionDate: { eq: sessionDate } },
      orderBy: { openedAt: "asc" },
      with: {
        ...SESSION_SOURCE_WITH,
        teacher: { columns: { name: true } },
        attendances: { where: { studentId: student.id } },
      },
    }),
    db.query.leaveRequests.findMany({
      where: {
        studentId: student.id,
        status: { in: ["APPROVED", "PENDING"] },
        dateFrom: { lte: sessionDate },
        dateTo: { gte: sessionDate },
      },
      columns: { studentId: true, type: true, status: true, dateFrom: true, dateTo: true },
    }),
    getSessionRules(),
    // D-28: absen harian kelasnya hari ini, jika wali kelas sudah membukanya.
    cls
      ? db.query.attendanceSessions.findFirst({
          where: { classId: cls.id, sessionDate: { eq: sessionDate } },
          with: {
            ...SESSION_SOURCE_WITH,
            teacher: { columns: { name: true } },
            attendances: { where: { studentId: student.id } },
          },
        })
      : Promise.resolve(undefined),
  ]);
  // PU-08: izin/sakit/dispensasi hari ini, dengan urutan yang sama seperti daftar hadir guru.
  const leave = leaveFor(leaves, student.id, now.date);
  // Tanpa kelas, hanya kegiatan untuk semua kelas yang relevan.
  const events = cls ? allEvents : allEvents.filter((e) => e.classes.length === 0);
  const myEventSessions = cls ? eventSessions.filter((s) => includesClass(sessionClasses(s), cls.id)) : [];
  const holiday = events.find((e) => e.type === "LIBUR");

  // Jadwal aktif kelasnya hari ini, di semester yang memuat hari ini (D-07).
  const schedules = cls
    ? await db.query.schedules.findMany({
        where: {
          classId: cls.id,
          day: now.weekday,
          isActive: true,
          semester: { startDate: { lte: sessionDate }, endDate: { gte: sessionDate } },
        },
        orderBy: { startTime: "asc" },
        with: {
          ...SCHEDULE_SOURCE_WITH,
          teacher: { columns: { name: true } },
          sessions: {
            where: { sessionDate: { eq: sessionDate } },
            limit: 1,
            with: { attendances: { where: { studentId: student.id } } },
          },
        },
      })
    : [];

  return {
    date: formatDate(now.now, tz),
    className: cls?.name ?? null,
    events: events.map((e) => ({ id: e.id, type: e.type, name: e.name, hasTeacher: e.teacherId !== null })),
    leave: leave ? { status: leave.status, label: LEAVE_TYPE_LABEL[leave.type] } : null,
    eventSessions: myEventSessions.map((s) => {
      const attendance = s.attendances[0];
      const open = isSessionOpen(s, now.now);
      return {
        id: s.id,
        name: s.event?.name ?? null,
        hours: sessionHours(s),
        teacherName: s.teacher.name,
        status: rosterStatus(attendance, leave),
        open,
        onTime: attendance || !leave ? onTimeNote(lessonTimes(s, checkoutRules), attendance, open) : null,
      };
    }),
    daily: dailySession
      ? (() => {
          const attendance = dailySession.attendances[0];
          const open = isSessionOpen(dailySession, now.now);
          const times = lessonTimes(dailySession, checkoutRules);
          return {
            hours: sessionHours(dailySession),
            teacherName: dailySession.teacher.name,
            status: rosterStatus(attendance, leave),
            open,
            checkout: checkoutLine(attendance, open, () => times.opensAt, true),
            onTime: attendance || !leave ? onTimeNote(times, attendance, open, "jam masuk") : null,
          };
        })()
      : null,
    holidayName: holiday?.name ?? null,
    schedules: schedules.map((s) => {
      const session = s.sessions[0];
      const attendance = session?.attendances[0];
      const open = session ? isSessionOpen(session, now.now) : false;
      const source = session && { ...session, schedule: s, event: null, dailyClass: null };
      const checkout = source ? checkoutLine(attendance, open, () => lessonTimes(source, checkoutRules).opensAt, false) : null;
      return {
        id: s.id,
        subject: s.subject.name,
        teacherName: s.teacher.name,
        start: dateToTime(s.startTime),
        end: dateToTime(s.endTime),
        hasSession: !!session,
        status: rosterStatus(attendance, leave),
        open,
        checkout,
        onTime: session && (attendance || !leave) ? onTimeNote(lessonTimes(source!, checkoutRules), attendance, open) : null,
      };
    }),
  };
};
