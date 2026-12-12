// Rekap kehadiran per periode (FR-14, FR-16), dari src/lib/attendance/report.ts. Satu sumber perhitungan untuk
// laporan admin, ekspor Excel, halaman orang tua, wali kelas, dan Guru BK, agar angkanya selalu sama.
// Aturan perhitungan ada di #lib/attendance/report-rules.ts.
//
// Rekap hanya menghitung sesi pelajaran (KBM). Sesi kegiatan sekolah (MD-09) dicatat terpisah
// supaya rekap mata pelajaran tidak tercampur.
//
// Iterasi 4: siswa dihitung terhadap sesi kelas tempat ia terdaftar pada tanggal sesi
// (class_enrollments). Siswa yang pindah kelas muncul di rekap kedua kelas, masing-masing hanya
// untuk tanggal ia terdaftar di sana.
//
// Dipindah di MG-14 (bukan MG-15) karena halaman wali kelas dan Guru BK memakainya. Bentuk query-nya sama dengan
// versi Prisma: `include` menjadi `with`, `some` menjadi filter relasi, `not: null` menjadi `isNotNull`.
// Pemanggil wajib sudah memanggil requireRole.
import { EmptyFilter } from "drizzle-orm";
import { compareClassNames, dbDate, enrolledBetween, isoDate } from "#lib/academic.js";
import {
  addToCounts,
  clipEnrollment,
  countClassSessions,
  emptyCounts,
  finalize,
  holidayDates,
  isCheckoutMissing,
  leaveDays,
  leaveFor,
  needsAttention,
  statusFor,
  sumCounts,
  type AttentionThresholds,
  type SchoolDays,
  type Segment,
} from "#lib/attendance/report-rules.js";
import { isSessionOpen } from "#lib/attendance/rules.js";
import {
  EVENT_SOURCE_WITH,
  SCHEDULE_SOURCE_WITH,
  eventAffects,
  includesClass,
  sessionClasses,
  sessionKind,
} from "#lib/attendance/source.js";
import type { LeaveStatus } from "#lib/enums.js";
import { db } from "../db.js";
import { schoolNow } from "../school-time.js";

export { addDays, parsePeriod } from "#lib/attendance/report-rules.js";
export type { ReportCounts, ReportStatus } from "#lib/attendance/report-rules.js";

/** Filter tanggal sesi untuk periode (inklusif). */
const sessionDateIn = (from: string, to: string) => ({ gte: dbDate(from), lte: dbDate(to) });

/** Izin yang ikut dihitung: disetujui, atau masih menunggu (PU-10). */
const COUNTED_LEAVE_STATUSES: LeaveStatus[] = ["APPROVED", "PENDING"];

/** Filter izin/sakit/dispensasi yang disetujui atau masih menunggu (PU-10) dan beririsan dengan periode. */
function leaveWhere(studentIds: number[], from: string, to: string) {
  return {
    studentId: { in: studentIds },
    status: { in: COUNTED_LEAVE_STATUSES },
    dateFrom: { lte: dbDate(to) },
    dateTo: { gte: dbDate(from) },
  };
}

/**
 * Bahan hari efektif per kelas (PU-11): hari jadwal pelajaran per semester dan hari libur di
 * kalender sekolah. Tanggal sesi ditambahkan pemanggil.
 */
export async function schoolDaysByClass(classIds: number[], from: string, to: string) {
  const [schedules, events] = await Promise.all([
    db.query.schedules.findMany({
      where: { classId: { in: classIds } },
      columns: { classId: true, day: true },
      with: { semester: { columns: { startDate: true, endDate: true } } },
    }),
    getCalendarEvents(from, to),
  ]);
  return (classId: number, sessionDates: Set<string>): SchoolDays => {
    const periods = new Map<string, { from: string; to: string; weekdays: Set<number> }>();
    for (const s of schedules) {
      if (s.classId !== classId) continue;
      const range = { from: isoDate(s.semester.startDate), to: isoDate(s.semester.endDate) };
      const key = `${range.from}/${range.to}`;
      const period = periods.get(key) ?? { ...range, weekdays: new Set<number>() };
      period.weekdays.add(s.day);
      periods.set(key, period);
    }
    return {
      weekdays: new Set(),
      periods: [...periods.values()],
      holidays: holidayDates(
        events.filter((e) => eventAffects(e, classId)),
        from,
        to,
      ),
      sessionDates,
    };
  };
}

/** Hitungan per hari tidak melewati hari ini: izin untuk besok belum terjadi. */
const untilToday = (to: string) => {
  const today = schoolNow().date;
  return to < today ? to : today;
};

/** Hari izin/sakit (PU-11) untuk satu siswa di satu kelas, dijumlahkan per bagian riwayat kelas. */
function leaveDaysInSegments(
  leaves: Parameters<typeof leaveDays>[0],
  studentId: number,
  segments: Segment[],
  schoolDays: SchoolDays,
  attendedDates: Set<string>,
  lastDay: string,
) {
  const total = { hariIzin: 0, hariSakit: 0 };
  for (const seg of segments) {
    const to = seg.to < lastDay ? seg.to : lastDay;
    if (seg.from > to) continue;
    const days = leaveDays(leaves, studentId, { from: seg.from, to, schoolDays, attendedDates });
    total.hariIzin += days.hariIzin;
    total.hariSakit += days.hariSakit;
  }
  return total;
}

/**
 * Jenis rekap: per pelajaran (sesi jadwal) atau harian (absen harian wali kelas, D-28). Keduanya memakai aturan
 * hitung yang sama, tetapi dari sesi yang berbeda, sehingga tidak saling tercampur.
 */
export type ReportKind = "KBM" | "HARIAN";

/**
 * Hitungan per siswa untuk sekumpulan kelas (`null` = semua kelas). Satu baris untuk setiap
 * pasangan siswa dan kelas; siswa hanya dihitung terhadap sesi pelajaran (atau absen harian) kelas itu pada
 * tanggal ia terdaftar di sana.
 */
async function buildClassRows(classIds: number[] | null, from: string, to: string, kind: ReportKind = "KBM") {
  const now = new Date();
  const enrollments = await db.query.classEnrollments.findMany({
    where: { classId: classIds ? { in: classIds } : EmptyFilter, ...enrolledBetween(from, to) },
    columns: { joinedAt: true, leftAt: true },
    with: {
      student: { columns: { id: true, nis: true, nisn: true, name: true } },
      class: { columns: { id: true, name: true } },
    },
  });

  type Student = (typeof enrollments)[number]["student"];
  const groups = new Map<string, { student: Student; cls: { id: number; name: string }; segments: Segment[] }>();
  for (const e of enrollments) {
    const key = `${e.student.id}:${e.class.id}`;
    const group = groups.get(key) ?? { student: e.student, cls: e.class, segments: [] };
    group.segments.push(clipEnrollment(e, from, to));
    groups.set(key, group);
  }
  const sessionClassIds = classIds ?? [...new Set(enrollments.map((e) => e.class.id))];
  const studentIds = [...new Set(enrollments.map((e) => e.student.id))];

  const found = sessionClassIds.length
    ? await db.query.attendanceSessions.findMany({
        where:
          kind === "HARIAN"
            ? { classId: { in: sessionClassIds }, sessionDate: sessionDateIn(from, to) }
            : {
                scheduleId: { isNotNull: true },
                schedule: { classId: { in: sessionClassIds } },
                sessionDate: sessionDateIn(from, to),
              },
        orderBy: { openedAt: "asc" },
        columns: { id: true, sessionDate: true, status: true, expiresAt: true, classId: true },
        with: { schedule: { columns: { classId: true } } },
      })
    : [];
  // Kelas sesi: kelas jadwal untuk sesi pelajaran, atau kelas absen harian.
  const sessions = found.map((s) => ({ ...s, ownerClassId: (s.schedule?.classId ?? s.classId)! }));

  const [attendances, leaves] = await Promise.all([
    db.query.attendance.findMany({
      where: { sessionId: { in: sessions.map((s) => s.id) }, studentId: { in: studentIds } },
      columns: { sessionId: true, studentId: true, status: true, checkOutAt: true, method: true },
    }),
    db.query.leaveRequests.findMany({
      where: leaveWhere(studentIds, from, to),
      columns: { studentId: true, type: true, status: true, dateFrom: true, dateTo: true },
    }),
  ]);
  const attendanceByKey = new Map(attendances.map((a) => [`${a.sessionId}:${a.studentId}`, a]));

  const sessionsByClass = new Map<number, { id: number; date: string; open: boolean }[]>();
  for (const s of sessions) {
    const list = sessionsByClass.get(s.ownerClassId) ?? [];
    list.push({ id: s.id, date: isoDate(s.sessionDate), open: isSessionOpen(s, now) });
    sessionsByClass.set(s.ownerClassId, list);
  }

  const daysFor = await schoolDaysByClass([...new Set(enrollments.map((e) => e.class.id))], from, to);
  const lastDay = untilToday(to);

  const rows = [...groups.values()].map(({ student, cls, segments }) => {
    const classSessions = sessionsByClass.get(cls.id) ?? [];
    const { counts, attendedDates } = countClassSessions({
      studentId: student.id,
      segments,
      sessions: classSessions,
      attendanceFor: (sessionId) => attendanceByKey.get(`${sessionId}:${student.id}`),
      leaves,
    });
    // Hari izin/sakit (PU-11) hanya untuk rekap pelajaran. Di rekap harian, kolom Izin dan Sakit sudah per hari.
    if (kind === "KBM") {
      const schoolDays = daysFor(cls.id, new Set(classSessions.map((s) => s.date)));
      Object.assign(counts, leaveDaysInSegments(leaves, student.id, segments, schoolDays, attendedDates, lastDay));
    }
    return { ...student, classId: cls.id, className: cls.name, counts: finalize(counts) };
  });
  rows.sort((a, b) => compareClassNames(a.className, b.className) || a.name.localeCompare(b.name, "id"));

  return { rows, sessionCount: sessions.length };
}

/** Rekap satu kelas: jumlah status per siswa dalam rentang tanggal, per pelajaran atau harian (D-28). */
export async function getClassReport(cls: { id: number; name: string }, from: string, to: string, kind: ReportKind = "KBM") {
  const { rows, sessionCount } = await buildClassRows([cls.id], from, to, kind);
  return {
    classId: cls.id,
    className: cls.name,
    kind,
    from,
    to,
    sessionCount,
    rows,
    totals: sumCounts(rows.map((r) => r.counts)),
  };
}

export type ClassReport = Awaited<ReturnType<typeof getClassReport>>;

/**
 * MD-08: siswa yang alpa atau terlambat mencapai batas dalam periode, diurutkan dari yang
 * paling banyak alpa. `classIds = null` untuk semua kelas.
 */
export async function getAttentionList(classIds: number[] | null, from: string, to: string, thresholds: AttentionThresholds) {
  const { rows } = await buildClassRows(classIds, from, to);
  return rows
    .map((r) => ({ ...r, reasons: needsAttention(r.counts, thresholds) }))
    .filter((r) => r.reasons.length > 0)
    .sort((a, b) => b.counts.ALPA - a.counts.ALPA || b.counts.TERLAMBAT - a.counts.TERLAMBAT || a.name.localeCompare(b.name));
}

/** Kegiatan dan hari libur pada kalender sekolah yang beririsan dengan periode (MD-07). */
export async function getCalendarEvents(from: string, to: string, classIds?: number[]) {
  const events = await db.query.schoolEvents.findMany({
    where: { dateFrom: { lte: dbDate(to) }, dateTo: { gte: dbDate(from) } },
    orderBy: { dateFrom: "desc", id: "desc" },
    columns: { id: true, name: true, type: true, dateFrom: true, dateTo: true },
    with: EVENT_SOURCE_WITH,
  });
  return classIds ? events.filter((e) => classIds.some((id) => eventAffects(e, id)) || e.classes.length === 0) : events;
}

export type CalendarEvent = Awaited<ReturnType<typeof getCalendarEvents>>[number];

/** Riwayat satu siswa per sesi dalam rentang tanggal (untuk orang tua, wali kelas, BK, dan detail laporan). */
export async function getStudentReport(studentId: number, from: string, to: string) {
  const now = new Date();

  const found = await db.query.students.findFirst({
    where: { id: studentId },
    columns: { id: true, nis: true, nisn: true, name: true },
    with: {
      enrollments: {
        where: enrolledBetween(from, to),
        orderBy: { joinedAt: "asc" },
        columns: { joinedAt: true, leftAt: true },
        with: { class: { columns: { id: true, name: true } } },
      },
    },
  });
  if (!found) return null;
  const { enrollments, ...profile } = found;
  // Bagian riwayat kelas di dalam periode. Kelas yang ditampilkan adalah kelas terakhir di periode.
  const segments = enrollments.map((e) => ({ classId: e.class.id, className: e.class.name, ...clipEnrollment(e, from, to) }));
  const student = { ...profile, className: segments.at(-1)?.className ?? "-" };
  const classOn = (date: string) => segments.find((s) => s.from <= date && date <= s.to)?.classId;

  const sessionWith = {
    schedule: { with: SCHEDULE_SOURCE_WITH },
    event: { with: EVENT_SOURCE_WITH },
    dailyClass: { columns: { id: true, name: true } },
    teacher: { columns: { name: true } },
    attendances: {
      where: { studentId },
      columns: { status: true, checkInAt: true, checkOutAt: true, method: true, manualReason: true },
    },
  } as const;

  // Sesi kelas siswa pada tanggal ia terdaftar, ditambah sesi lain yang memang ia hadiri. Prisma `some` menjadi
  // filter relasi `attendances: { studentId }` (EXISTS).
  const ownSessionFilters = segments.map((s) => ({ schedule: { classId: s.classId }, sessionDate: sessionDateIn(s.from, s.to) }));
  const classIds = [...new Set(segments.map((s) => s.classId))];
  const [sessions, eventSessions, dailySessions, leaves, calendar, daysFor] = await Promise.all([
    db.query.attendanceSessions.findMany({
      where: {
        sessionDate: sessionDateIn(from, to),
        scheduleId: { isNotNull: true },
        OR: [...ownSessionFilters, { attendances: { studentId } }],
      },
      orderBy: { openedAt: "desc" },
      with: sessionWith,
    }),
    db.query.attendanceSessions.findMany({
      where: { sessionDate: sessionDateIn(from, to), eventId: { isNotNull: true } },
      orderBy: { openedAt: "desc" },
      with: sessionWith,
    }),
    // D-28: absen harian kelas-kelasnya di periode ini.
    classIds.length
      ? db.query.attendanceSessions.findMany({
          where: { sessionDate: sessionDateIn(from, to), classId: { in: classIds } },
          orderBy: { openedAt: "desc" },
          with: sessionWith,
        })
      : Promise.resolve([]),
    db.query.leaveRequests.findMany({
      where: { studentId, dateFrom: { lte: dbDate(to) }, dateTo: { gte: dbDate(from) } },
      orderBy: { dateFrom: "desc" },
      // I4-16: lampiran surat untuk daftar izin di riwayat siswa.
      with: { attachment: { columns: { id: true, mimeType: true, deletedAt: true } } },
    }),
    getCalendarEvents(from, to, classIds),
    schoolDaysByClass(classIds, from, to),
  ]);
  // Izin yang ditolak diabaikan; yang masih menunggu ditampilkan "Izin menunggu", bukan alpa (PU-10).
  const activeLeaves = leaves.filter((l) => l.status !== "REJECTED");

  type Session = (typeof sessions)[number];
  const toItem = (s: Session, counts: ReturnType<typeof emptyCounts>) => {
    const attendance = s.attendances[0];
    const open = isSessionOpen(s, now);
    const status = statusFor(attendance, leaveFor(activeLeaves, studentId, isoDate(s.sessionDate)), open);
    addToCounts(counts, status, attendance, open);
    return {
      sessionId: s.id,
      kind: sessionKind(s),
      openedAt: s.openedAt,
      subject: s.schedule?.subject.name ?? s.event?.name ?? "Absen harian",
      className: s.schedule?.class.name ?? null,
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
  // PU-11: hari izin/sakit untuk rapor, dari sesi pelajaran kelasnya sendiri dan kalender sekolah.
  const isOwn = (s: Session) => s.schedule !== null && classOn(isoDate(s.sessionDate)) === s.schedule.classId;
  const ownSessions = sessions.filter(isOwn);
  const attendedDates = new Set(ownSessions.filter((s) => s.attendances.length > 0).map((s) => isoDate(s.sessionDate)));
  const lastDay = untilToday(to);
  for (const classId of classIds) {
    const classSegments = segments.filter((s) => s.classId === classId);
    const sessionDates = new Set(ownSessions.filter((s) => s.schedule!.classId === classId).map((s) => isoDate(s.sessionDate)));
    const days = leaveDaysInSegments(leaves, studentId, classSegments, daysFor(classId, sessionDates), attendedDates, lastDay);
    counts.hariIzin += days.hariIzin;
    counts.hariSakit += days.hariSakit;
  }
  // Kehadiran kegiatan sekolah dicatat terpisah dan tidak memengaruhi rekap KBM.
  const eventCounts = emptyCounts();
  const eventItems = eventSessions
    .filter((s) => {
      if (s.attendances.length > 0) return true;
      const classId = classOn(isoDate(s.sessionDate));
      return classId !== undefined && includesClass(sessionClasses(s), classId);
    })
    .map((s) => toItem(s, eventCounts));

  // D-28: absen harian dihitung terpisah, hanya untuk hari siswa terdaftar di kelas itu.
  const dailyCounts = emptyCounts();
  const dailyItems = dailySessions
    .filter((s) => classOn(isoDate(s.sessionDate)) === s.classId)
    .map((s) => toItem(s, dailyCounts));

  return {
    student,
    from,
    to,
    items,
    eventItems,
    dailyItems,
    leaves,
    calendar,
    counts: finalize(counts),
    eventCounts: finalize(eventCounts),
    dailyCounts: finalize(dailyCounts),
  };
}

export type StudentReport = NonNullable<Awaited<ReturnType<typeof getStudentReport>>>;
