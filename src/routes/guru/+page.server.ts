// Beranda guru (FR-03, MG-13), dari src/app/guru/page.tsx, serta `openSession` dan `openEventSession` di
// src/app/guru/actions.ts: jadwal mengajar hari ini, kegiatan yang ditanggung jawabi, dan tombol buka sesi.
// Semua teks jam dan keputusan "boleh dibuka atau tidak" dihitung di server dengan waktu server (NFR-03).
import { randomBytes } from "node:crypto";
import { fail, redirect } from "@sveltejs/kit";
import { and, eq, exists, inArray } from "drizzle-orm";
import { dbDate, formatDay, formatDayRange, isoDate, rangeCovers, semesterLabel } from "#lib/academic.js";
import { holidayFor, isSessionOpen, planSessionOpen, sessionWindow, type SessionWindow } from "#lib/attendance/rules.js";
import { classLabel } from "#lib/attendance/source.js";
import { config } from "#lib/server/config.js";
import type { FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { DAY_LABELS, dateToTime, minutesToHhmm } from "#lib/schedule-time.js";
import { getEventsOn } from "#lib/server/attendance/calendar.js";
import { getDailyStatus, openDailySession } from "#lib/server/attendance/daily.js";
import { getTodayOverview, type SessionOverview } from "#lib/server/attendance/dashboard.js";
import { logAudit } from "#lib/server/audit.js";
import { db } from "#lib/server/db.js";
import { isUniqueViolation } from "#lib/server/db-errors.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import { enrollmentCoversSql, getCurrentSemester } from "#lib/server/queries/academic.js";
import { attendanceSessions, classEnrollments, leaveRequests } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { getCheckoutSettings } from "#lib/server/settings.js";
import { formatDate, hhmmToMinutes, zonedToUtc } from "#lib/time.js";
import type { Actions, PageServerLoad } from "./$types";

type Now = ReturnType<typeof schoolNow>;

/** Angka kehadiran satu sesi untuk kartu di beranda. */
function sessionStats(st: SessionOverview) {
  const present = st.hadir + st.terlambat;
  return {
    present,
    totalStudents: st.totalStudents,
    terlambat: st.terlambat,
    sudahSelesai: st.sudahSelesai,
    tidakSelesai: st.tidakSelesai,
    izin: st.izin,
    dispensasi: st.dispensasi,
    pkl: st.pkl,
    menungguIzin: st.menungguIzin,
    pct: st.totalStudents ? Math.round((present / st.totalStudents) * 100) : 0,
  };
}

/** FR-03: jendela buka sesi untuk jam "HH:MM" pada hari `day` (1 = Senin). */
function windowFor(day: number, start: string, end: string, now: Now) {
  return sessionWindow(
    { day, startMinutes: hhmmToMinutes(start), endMinutes: hhmmToMinutes(end) },
    now,
    config.openSessionEarlyMinutes,
  );
}

/** Teks pengganti tombol buka sesi saat sesi belum atau tidak lagi bisa dibuka, `null` jika bisa dibuka. */
function closedText(window: SessionWindow, endedText: string) {
  if (window.ok) return null;
  return window.reason === "TOO_EARLY" ? `Sesi bisa dibuka mulai pukul ${minutesToHhmm(window.opensAtMinutes!)}.` : endedText;
}

/** Pengajuan izin yang menunggu dari siswa kelas wali. `db.$count` hanya menerima SQL, jadi filter relasinya EXISTS. */
function countPendingLeaves(homeroomIds: number[], date: string) {
  return db.$count(
    leaveRequests,
    and(
      eq(leaveRequests.status, "PENDING"),
      exists(
        db
          .select({ id: classEnrollments.id })
          .from(classEnrollments)
          .where(
            and(
              eq(classEnrollments.studentId, leaveRequests.studentId),
              inArray(classEnrollments.classId, homeroomIds),
              enrollmentCoversSql(date),
            ),
          ),
      ),
    ),
  );
}

export const load: PageServerLoad = async ({ locals }) => {
  const { teacherId, homeroomClasses } = await requireTeacher(locals);
  const now = schoolNow();
  const sessionDate = dbDate(now.date);
  const homeroomIds = homeroomClasses.map((c) => c.id);

  const [events, pendingLeaves, semester] = await Promise.all([
    getEventsOn(now.date),
    homeroomIds.length ? countPendingLeaves(homeroomIds, now.date) : Promise.resolve(0),
    getCurrentSemester(),
  ]);
  // Hari ini di dalam semester berjalan? Di luar itu (libur antarsemester) sesi pelajaran tidak bisa dibuka.
  const inSemester = !!semester && rangeCovers(semester, now.date);
  const myEvents = events.filter((e) => e.type === "KEGIATAN" && e.teacherId === teacherId && e.startTime && e.endTime);
  const myEventSessions = myEvents.length
    ? await db.query.attendanceSessions.findMany({
        where: { eventId: { in: myEvents.map((e) => e.id) }, sessionDate: { eq: sessionDate } },
        orderBy: { openedAt: "desc" },
      })
    : [];

  // Iterasi 4 (D-07): hanya jadwal aktif di semester berjalan.
  const schedules = semester
    ? await db.query.schedules.findMany({
        where: { teacherId, semesterId: semester.id, isActive: true },
        orderBy: { day: "asc", startTime: "asc" },
        with: {
          class: { columns: { id: true, name: true } },
          subject: { columns: { name: true } },
          sessions: { where: { sessionDate: { eq: sessionDate } }, limit: 1 },
        },
      })
    : [];
  const today = inSemester ? schedules.filter((s) => s.day === now.weekday) : [];
  const otherClassIds = [...new Set(today.map((s) => s.classId))].filter((id) => !homeroomIds.includes(id));
  const [overview, otherClasses, daily] = await Promise.all([
    getTodayOverview({ teacherId }),
    otherClassIds.length
      ? db.query.classes.findMany({
          where: { id: { in: otherClassIds } },
          columns: { id: true },
          with: { homeroomTeacher: { columns: { name: true } } },
        })
      : Promise.resolve([]),
    homeroomClasses.length ? getDailyStatus(homeroomClasses) : Promise.resolve(null),
  ]);
  const statsBySession = new Map(overview.sessions.map((s) => [s.id, s]));
  const homeroomName = new Map(otherClasses.flatMap((c) => (c.homeroomTeacher ? [[c.id, c.homeroomTeacher.name] as const] : [])));
  const classesOf = (e: { classes: { class: { name: string } }[] }) =>
    classLabel(e.classes.length ? e.classes.map((c) => c.class) : null);

  return {
    date: formatDate(now.now, config.timezone),
    // D-28: absen harian kelas wali (absen pagi dan absen pulang).
    daily: daily && {
      hours: daily.hours,
      lateAfterMinutes: config.lateAfterMinutes,
      classes: daily.classes.map((c) => {
        const st = c.session ? statsBySession.get(c.session.id) : undefined;
        return { id: c.id, name: c.name, session: c.session, closedText: c.closedText, stats: st ? sessionStats(st) : null };
      }),
    },
    inSemester,
    todayCount: today.length,
    activeSessions: overview.totals.activeSessions,
    pendingLeaves,
    events: events.map((e) => ({ id: e.id, type: e.type, name: e.name, classLabel: classesOf(e) })),
    myEvents: myEvents.map((e) => {
      const start = dateToTime(e.startTime!);
      const end = dateToTime(e.endTime!);
      const session = myEventSessions.find((s) => s.eventId === e.id);
      return {
        id: e.id,
        name: e.name,
        start,
        end,
        classLabel: classesOf(e),
        ownLocation: e.latitude != null,
        session: session ? { id: session.id, open: isSessionOpen(session, now.now) } : null,
        closedText: closedText(windowFor(now.weekday, start, end, now), "Jam kegiatan sudah selesai."),
      };
    }),
    semester: semester
      ? {
          label: semesterLabel(semester),
          outsideText:
            now.date > isoDate(semester.endDate)
              ? `${semesterLabel(semester)} sudah berakhir pada ${formatDay(semester.endDate)}. Sesi pelajaran bisa dibuka lagi setelah semester berikutnya dimulai.`
              : `${semesterLabel(semester)} dimulai pada ${formatDay(semester.startDate)}.`,
        }
      : null,
    today: today.map((s) => {
      const start = dateToTime(s.startTime);
      const end = dateToTime(s.endTime);
      const session = s.sessions[0];
      const st = session ? statsBySession.get(session.id) : undefined;
      return {
        id: s.id,
        title: `${s.subject.name} · ${s.class.name}`,
        start,
        end,
        minutes: hhmmToMinutes(end) - hhmmToMinutes(start),
        session: session ? { id: session.id, open: isSessionOpen(session, now.now) } : null,
        stats: st
          ? {
              ...sessionStats(st),
              // PU-07: guru mapel melihat izin, tetapi konfirmasinya tugas wali kelas.
              homeroomNote:
                !homeroomIds.includes(s.classId) && st.izin + st.menungguIzin > 0
                  ? `Izin/sakit kelas ${s.class.name} dikonfirmasi oleh wali kelas${
                      homeroomName.has(s.classId) ? `, ${homeroomName.get(s.classId)}` : " (belum diatur Admin TU)"
                    }.`
                  : null,
            }
          : null,
        holidayName: holidayFor(events, s.classId)?.name ?? null,
        closedText: closedText(windowFor(s.day, start, end, now), "Jam pelajaran sudah selesai."),
      };
    }),
    weekly: schedules.map((s) => ({
      id: s.id,
      day: DAY_LABELS[s.day],
      isToday: s.day === now.weekday,
      time: `${dateToTime(s.startTime)}-${dateToTime(s.endTime)}`,
      title: `${s.subject.name} · ${s.class.name}`,
    })),
  };
};

const WINDOW_MESSAGE = {
  WRONG_DAY: "Jadwal ini bukan untuk hari ini.",
  TOO_EARLY: "Sesi belum bisa dibuka.",
  ENDED: "Jam pelajaran ini sudah selesai.",
} as const;

/**
 * QR berlaku sampai jam selesai ditambah tambahan waktu absen selesai di Pengaturan. Absen masuk tetap hanya sampai
 * jam selesai.
 */
async function expiresAt(date: string, end: string) {
  const { graceMinutes } = await getCheckoutSettings();
  return new Date(zonedToUtc(date, end, config.timezone).getTime() + graceMinutes * 60_000);
}

export const actions: Actions = {
  /** FR-03, FR-04: guru membuka sesi absensi untuk jadwal mengajarnya hari ini. */
  open: async ({ locals, request }) => {
    const { user, teacherId } = await requireTeacher(locals);
    const scheduleId = parseId(String((await request.formData()).get("scheduleId") ?? ""));
    const reject = async (reason: string, message: string, extra: Record<string, number> = {}) => {
      await logAudit({
        userId: user.id,
        action: "SESSION_OPEN_REJECTED",
        entity: "schedules",
        entityId: scheduleId ?? undefined,
        detail: { reason, ...extra },
      });
      return fail(400, { message } satisfies FormState);
    };

    const schedule = scheduleId
      ? await db.query.schedules.findFirst({
          where: { id: scheduleId },
          with: {
            class: { columns: { id: true, name: true } },
            subject: { columns: { name: true } },
            semester: { with: { academicYear: { columns: { name: true } } } },
          },
        })
      : undefined;
    if (!scheduleId || !schedule || schedule.teacherId !== teacherId)
      return reject("NOT_OWNER", "Anda tidak mengajar jadwal ini.");

    const now = schoolNow();
    // Iterasi 4 (D-07): jadwal yang dinonaktifkan atau milik semester lain tidak bisa dibuka sesinya.
    if (!schedule.isActive) return reject("INACTIVE", "Jadwal ini sudah dinonaktifkan Admin TU, jadi sesinya tidak bisa dibuka.");
    if (!rangeCovers(schedule.semester, now.date)) {
      return reject(
        "OUTSIDE_SEMESTER",
        `Jadwal ini milik ${semesterLabel(schedule.semester)} (${formatDayRange(schedule.semester.startDate, schedule.semester.endDate)}). Hari ini di luar semester itu, jadi sesinya tidak bisa dibuka.`,
      );
    }
    const start = dateToTime(schedule.startTime);
    const end = dateToTime(schedule.endTime);
    const window = windowFor(schedule.day, start, end, now);
    if (!window.ok) {
      const extra =
        window.reason === "TOO_EARLY" ? ` Bisa dibuka mulai ${config.openSessionEarlyMinutes} menit sebelum ${start}.` : "";
      return reject(window.reason, WINDOW_MESSAGE[window.reason] + extra);
    }

    // MD-07: pada hari libur di kalender sekolah, sesi pelajaran biasa tidak bisa dibuka (mencegah alpa palsu).
    const holiday = holidayFor(await getEventsOn(now.date, schedule.classId), schedule.classId);
    if (holiday) {
      return reject(
        "HOLIDAY",
        `Hari ini libur untuk kelas ${schedule.class.name}: ${holiday.name}. Sesi pelajaran tidak bisa dibuka.`,
        {
          eventId: holiday.id,
        },
      );
    }

    // Satu sesi per jadwal per hari (dijaga unique schedule_id + session_date). Jika sudah ada, buka kembali sesi yang sama.
    const sessionDate = dbDate(now.date);
    const findExisting = () => db.query.attendanceSessions.findFirst({ where: { scheduleId, sessionDate: { eq: sessionDate } } });
    const plan = planSessionOpen((await findExisting()) ?? null, now.now);

    let sessionId: number;
    if (plan.kind === "reuse") {
      sessionId = plan.sessionId;
      if (plan.reopen) {
        await db.update(attendanceSessions).set({ status: "ACTIVE" }).where(eq(attendanceSessions.id, sessionId));
        await logAudit({ userId: user.id, action: "SESSION_REOPEN", entity: "attendance_sessions", entityId: sessionId });
      }
    } else {
      try {
        const [session] = await db
          .insert(attendanceSessions)
          .values({
            teacherId,
            scheduleId,
            qrToken: randomBytes(32).toString("base64url"),
            sessionDate,
            openedAt: now.now,
            expiresAt: await expiresAt(now.date, end),
          })
          .returning({ id: attendanceSessions.id });
        sessionId = session.id;
        await logAudit({
          userId: user.id,
          action: "SESSION_OPEN",
          entity: "attendance_sessions",
          entityId: session.id,
          detail: { scheduleId, className: schedule.class.name, subject: schedule.subject.name },
        });
      } catch (error) {
        // Tombol ditekan dua kali: sesi sudah dibuat oleh permintaan pertama, jadi langsung dibuka saja.
        if (!isUniqueViolation(error, "attendance_sessions_schedule_id_session_date_key")) throw error;
        const created = await findExisting();
        if (!created) throw error;
        sessionId = created.id;
      }
    }

    redirect(303, `/guru/sesi/${sessionId}`);
  },

  /** D-28: wali kelas membuka absen harian kelas walinya hari ini. */
  openDaily: async ({ locals, request }) => {
    const { user, homeroomClasses } = await requireTeacher(locals);
    const classId = parseId(String((await request.formData()).get("classId") ?? ""));
    const result = classId
      ? await openDailySession(user, classId, { homeroomClassIds: homeroomClasses.map((c) => c.id) })
      : { error: "Kelas tidak ditemukan." };
    if ("error" in result) return fail(400, { message: result.error } satisfies FormState);
    redirect(303, `/guru/sesi/${result.sessionId}`);
  },

  /** MD-09: guru penanggung jawab membuka sesi absensi untuk kegiatan sekolah hari ini. */
  openEvent: async ({ locals, request }) => {
    const { user, teacherId } = await requireTeacher(locals);
    const eventId = parseId(String((await request.formData()).get("eventId") ?? ""));

    const event = eventId
      ? await db.query.schoolEvents.findFirst({
          where: { id: eventId },
          with: { classes: { columns: {}, with: { class: { columns: { name: true } } } } },
        })
      : undefined;
    if (!eventId || !event || event.type !== "KEGIATAN" || event.teacherId !== teacherId || !event.startTime || !event.endTime) {
      await logAudit({
        userId: user.id,
        action: "SESSION_OPEN_REJECTED",
        entity: "school_events",
        entityId: eventId ?? undefined,
        detail: { reason: "NOT_OWNER" },
      });
      return fail(400, { message: "Anda bukan penanggung jawab kegiatan ini." } satisfies FormState);
    }

    const now = schoolNow();
    if (!rangeCovers({ startDate: event.dateFrom, endDate: event.dateTo }, now.date)) {
      return fail(400, { message: "Kegiatan ini tidak berlangsung hari ini." } satisfies FormState);
    }

    const start = dateToTime(event.startTime);
    const end = dateToTime(event.endTime);
    const window = windowFor(now.weekday, start, end, now);
    if (!window.ok) {
      const extra =
        window.reason === "TOO_EARLY" ? ` Bisa dibuka mulai ${config.openSessionEarlyMinutes} menit sebelum ${start}.` : "";
      const message =
        (window.reason === "ENDED" ? "Jam kegiatan hari ini sudah selesai." : WINDOW_MESSAGE[window.reason]) + extra;
      return fail(400, { message } satisfies FormState);
    }

    // Satu sesi per kegiatan per hari, sama seperti jadwal pelajaran.
    const sessionDate = dbDate(now.date);
    const findExisting = () => db.query.attendanceSessions.findFirst({ where: { eventId, sessionDate: { eq: sessionDate } } });
    const plan = planSessionOpen((await findExisting()) ?? null, now.now);

    let sessionId: number;
    if (plan.kind === "reuse") {
      sessionId = plan.sessionId;
      if (plan.reopen) {
        await db.update(attendanceSessions).set({ status: "ACTIVE" }).where(eq(attendanceSessions.id, sessionId));
        await logAudit({ userId: user.id, action: "SESSION_REOPEN", entity: "attendance_sessions", entityId: sessionId });
      }
    } else {
      try {
        const [session] = await db
          .insert(attendanceSessions)
          .values({
            teacherId,
            eventId,
            qrToken: randomBytes(32).toString("base64url"),
            sessionDate,
            openedAt: now.now,
            expiresAt: await expiresAt(now.date, end),
          })
          .returning({ id: attendanceSessions.id });
        sessionId = session.id;
        await logAudit({
          userId: user.id,
          action: "SESSION_OPEN",
          entity: "attendance_sessions",
          entityId: session.id,
          detail: { eventId, name: event.name, classNames: event.classes.map((c) => c.class.name) },
        });
      } catch (error) {
        if (!isUniqueViolation(error, "attendance_sessions_event_id_session_date_key")) throw error;
        const created = await findExisting();
        if (!created) throw error;
        sessionId = created.id;
      }
    }

    redirect(303, `/guru/sesi/${sessionId}`);
  },
};
