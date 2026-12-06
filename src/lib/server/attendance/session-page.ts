// Data halaman detail sesi (FR-13, MG-13) yang sama untuk guru (/guru/sesi/[id]) dan Admin TU (/admin/sesi/[id]).
// Di aplikasi lama bagian ini ditulis dua kali, di kedua page.tsx. Semua jam sudah diformat di server dengan zona
// waktu sekolah, supaya tampilannya tidak bergantung zona waktu browser. Pemanggil wajib sudah memanggil requireRole.
import { attendanceStatus, canRecordManual, isSessionOpen, onTimeDeadline } from "#lib/attendance/rules.js";
import { classLabel, sessionClasses, sessionHeading, sessionHours, type SessionSource } from "#lib/attendance/source.js";
import { config } from "#lib/server/config.js";
import { formatDate, formatTime, zonedParts } from "#lib/time.js";
import { schoolNow } from "../school-time.js";
import { getSessionRoster } from "./roster.js";
import { lessonTimes } from "./session.js";

type Session = {
  id: number;
  sessionDate: Date;
  status: string;
  openedAt: Date;
  expiresAt: Date;
  eventId: number | null;
} & SessionSource;

export async function getSessionPageData(session: Session) {
  const tz = config.timezone;
  const time = (d: Date) => formatTime(d, tz);
  const open = isSessionOpen(session);
  const times = lessonTimes(session);
  const roster = await getSessionRoster(session);
  const classes = sessionClasses(session);
  const canManual = canRecordManual(zonedParts(session.openedAt, tz).date, schoolNow().date);

  return {
    id: session.id,
    heading: sessionHeading(session),
    isEvent: !!session.event,
    eventId: session.eventId,
    open,
    date: formatDate(session.openedAt, tz),
    hours: sessionHours(session),
    // Batas Terlambat dihitung sampai detik dari jam sesi dibuka, jadi detiknya ikut ditampilkan (PU-04).
    openedAt: formatTime(session.openedAt, tz, { seconds: true }),
    onTimeUntil: formatTime(onTimeDeadline(session.openedAt, config.lateAfterMinutes), tz, { seconds: true }),
    lateAfterMinutes: config.lateAfterMinutes,
    times: { end: time(times.end), checkoutOpensAt: time(times.opensAt), checkoutClosesAt: time(times.closesAt) },
    roster: {
      summary: roster.summary,
      rows: roster.rows.map(({ checkInAt, checkOutAt, ...row }) => ({
        ...row,
        checkIn: checkInAt ? time(checkInAt) : null,
        checkOut: checkOutAt ? time(checkOutAt) : null,
      })),
    },
    className: classLabel(classes),
    showClass: classes === null || classes.length > 1,
    /** MD-01: jika diisi, guru/admin bisa menandai kehadiran secara manual di sesi ini (hanya hari ini). */
    manual: canManual ? { defaultStatus: attendanceStatus(session.openedAt, new Date(), config.lateAfterMinutes) } : null,
  };
}

export type SessionPageData = Awaited<ReturnType<typeof getSessionPageData>>;
