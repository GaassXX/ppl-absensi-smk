// D-28 (permintaan 13 Desember 2026): absen harian wali kelas. Wali kelas membuka satu sesi per kelas per hari: absen
// pagi memakai absen masuk (terlambat setelah jam masuk + batas terlambat), absen pulang memakai absen selesai (dibuka
// sekian menit sebelum jam pulang). Jam masuk dan jam pulang diatur Admin TU di Pengaturan, sama untuk semua kelas,
// dan disalin ke sesi saat dibuka. QR yang berganti, GPS, absen manual, dan daftar hadir sama dengan sesi pelajaran.
//
// Admin TU bisa membuka sesi ini sebagai cadangan jika wali kelas berhalangan. Sesinya tetap tercatat milik wali kelas,
// supaya wali kelas bisa melanjutkannya dari berandanya. Rekap harian dihitung terpisah dari rekap per pelajaran
// (#lib/server/attendance/report.ts). Pemanggil wajib sudah memanggil requireRole.
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { dbDate, formatDay, rangeCovers, semesterLabel } from "#lib/academic.js";
import { holidayFor, isSessionOpen, planSessionOpen, sessionWindow } from "#lib/attendance/rules.js";
import { minutesToHhmm, timeToDate } from "#lib/schedule-time.js";
import { hhmmToMinutes, zonedToUtc } from "#lib/time.js";
import { logAudit } from "../audit.js";
import type { CurrentUser } from "../auth.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { isUniqueViolation } from "../db-errors.js";
import { getCurrentSemester } from "../queries/academic.js";
import { attendanceSessions } from "../schema.js";
import { schoolNow } from "../school-time.js";
import { getCheckoutSettings, getDailySettings } from "../settings.js";
import { getEventsOn } from "./calendar.js";

type Now = ReturnType<typeof schoolNow>;

/** Bahan pemeriksaan `closedReason` yang sama untuk semua kelas: pengaturan, semester, dan kalender hari ini. */
async function openContext(now: Now) {
  const [daily, semester, events] = await Promise.all([getDailySettings(), getCurrentSemester(), getEventsOn(now.date)]);
  return { daily, semester, events };
}

/**
 * Bisa atau tidaknya absen harian dibuka sekarang untuk kelas ini. `null` berarti bisa. Pemeriksaannya sama dengan
 * sesi pelajaran: hari ini di dalam semester berjalan, bukan hari libur kelas itu, dan mulai 15 menit sebelum jam masuk
 * sampai sebelum jam pulang.
 */
function closedReason(
  { daily, semester, events }: Awaited<ReturnType<typeof openContext>>,
  classId: number,
  className: string,
  now: Now,
) {
  if (!semester || !rangeCovers(semester, now.date)) {
    return semester
      ? `Hari ini di luar ${semesterLabel(semester)} (${formatDay(semester.startDate)} sampai ${formatDay(semester.endDate)}), jadi absen harian tidak bisa dibuka.`
      : "Belum ada semester yang berjalan, jadi absen harian tidak bisa dibuka.";
  }
  const holiday = holidayFor(events, classId);
  if (holiday) return `Hari ini libur untuk kelas ${className}: ${holiday.name}. Absen harian tidak dibuka.`;
  const window = sessionWindow(
    { day: now.weekday, startMinutes: hhmmToMinutes(daily.startTime), endMinutes: hhmmToMinutes(daily.endTime) },
    now,
    config.openSessionEarlyMinutes,
  );
  if (window.ok) return null;
  return window.reason === "TOO_EARLY"
    ? `Absen harian bisa dibuka mulai pukul ${minutesToHhmm(window.opensAtMinutes!)}.`
    : `Jam pulang (${daily.endTime}) sudah lewat. Absen harian hari ini tidak bisa dibuka lagi.`;
}

export type DailyOpenResult = { sessionId: number } | { error: string };

/**
 * Membuka absen harian kelas hari ini, atau membuka kembali sesi yang sama jika sudah ada (satu sesi per kelas per
 * hari). Guru: hanya kelas walinya (`homeroomClassIds`). Admin TU: kelas mana pun yang sudah punya wali kelas.
 */
export async function openDailySession(
  user: CurrentUser,
  classId: number,
  { homeroomClassIds = [] }: { homeroomClassIds?: number[] } = {},
): Promise<DailyOpenResult> {
  const reject = async (reason: string, error: string) => {
    await logAudit({
      userId: user.id,
      action: "SESSION_OPEN_REJECTED",
      entity: "classes",
      entityId: classId,
      detail: { reason, kind: "HARIAN" },
    });
    return { error };
  };

  if (user.role !== "ADMIN" && !homeroomClassIds.includes(classId)) {
    return reject("NOT_HOMEROOM", "Absen harian dibuka oleh wali kelas. Anda bukan wali kelas ini.");
  }
  const cls = await db.query.classes.findFirst({
    where: { id: classId },
    columns: { id: true, name: true, homeroomTeacherId: true },
  });
  if (!cls) return reject("NOT_FOUND", "Kelas tidak ditemukan.");
  if (!cls.homeroomTeacherId) {
    return reject("NO_HOMEROOM", `Kelas ${cls.name} belum punya wali kelas. Atur wali kelasnya dulu di menu Kelas.`);
  }

  const now = schoolNow();
  const reason = closedReason(await openContext(now), cls.id, cls.name, now);
  if (reason) return reject("CLOSED", reason);

  const sessionDate = dbDate(now.date);
  const findExisting = () => db.query.attendanceSessions.findFirst({ where: { classId, sessionDate: { eq: sessionDate } } });
  const plan = planSessionOpen((await findExisting()) ?? null, now.now);
  if (plan.kind === "reuse") {
    if (plan.reopen) {
      await db.update(attendanceSessions).set({ status: "ACTIVE" }).where(eq(attendanceSessions.id, plan.sessionId));
      await logAudit({ userId: user.id, action: "SESSION_REOPEN", entity: "attendance_sessions", entityId: plan.sessionId });
    }
    return { sessionId: plan.sessionId };
  }

  const [daily, { graceMinutes }] = await Promise.all([getDailySettings(), getCheckoutSettings()]);
  try {
    const [session] = await db
      .insert(attendanceSessions)
      .values({
        // Sesi milik wali kelas, juga saat dibuka Admin TU, supaya wali kelas bisa melanjutkannya.
        teacherId: cls.homeroomTeacherId,
        classId,
        startTime: timeToDate(daily.startTime),
        endTime: timeToDate(daily.endTime),
        qrToken: randomBytes(32).toString("base64url"),
        sessionDate,
        openedAt: now.now,
        expiresAt: new Date(zonedToUtc(now.date, daily.endTime, config.timezone).getTime() + graceMinutes * 60_000),
      })
      .returning({ id: attendanceSessions.id });
    await logAudit({
      userId: user.id,
      action: "SESSION_OPEN",
      entity: "attendance_sessions",
      entityId: session.id,
      detail: { kind: "HARIAN", classId, className: cls.name, byAdmin: user.role === "ADMIN" },
    });
    return { sessionId: session.id };
  } catch (error) {
    // Tombol ditekan dua kali, atau wali kelas dan Admin TU membuka bersamaan.
    if (!isUniqueViolation(error, "attendance_sessions_class_id_session_date_key")) throw error;
    const created = await findExisting();
    if (!created) throw error;
    return { sessionId: created.id };
  }
}

/**
 * Absen harian hari ini untuk kelas-kelas ini: sesinya (jika sudah dibuka) dan keterangan jika belum bisa dibuka.
 * Dipakai beranda wali kelas dan halaman Absen Harian Admin TU.
 */
export async function getDailyStatus(classes: { id: number; name: string }[]) {
  const now = schoolNow();
  const [ctx, sessions] = await Promise.all([
    openContext(now),
    classes.length
      ? db.query.attendanceSessions.findMany({
          where: { classId: { in: classes.map((c) => c.id) }, sessionDate: { eq: dbDate(now.date) } },
          columns: { id: true, classId: true, status: true, expiresAt: true },
        })
      : Promise.resolve([]),
  ]);
  return {
    hours: { start: ctx.daily.startTime, end: ctx.daily.endTime },
    classes: classes.map((c) => {
      const session = sessions.find((s) => s.classId === c.id);
      return {
        ...c,
        session: session ? { id: session.id, open: isSessionOpen(session, now.now) } : null,
        // Kenapa belum atau tidak lagi bisa dibuka. Sesi yang sudah ada tetap bisa dilihat daftar hadirnya.
        closedText: closedReason(ctx, c.id, c.name, now),
      };
    }),
  };
}
