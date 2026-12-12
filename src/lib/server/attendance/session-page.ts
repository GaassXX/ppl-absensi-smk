// Data halaman detail sesi (FR-13, MG-13) yang sama untuk guru (/guru/sesi/[id]) dan Admin TU (/admin/sesi/[id]).
// Di aplikasi lama bagian ini ditulis dua kali, di kedua page.tsx. Semua jam sudah diformat di server dengan zona
// waktu sekolah, supaya tampilannya tidak bergantung zona waktu browser. Pemanggil wajib sudah memanggil requireRole.
import { attendanceStatus, canRecordManual, isSessionOpen } from "#lib/attendance/rules.js";
import {
  classLabel,
  sessionClasses,
  sessionHeading,
  sessionHours,
  sessionKind,
  type SessionSource,
} from "#lib/attendance/source.js";
import { config } from "#lib/server/config.js";
import { formatDate, formatTime, zonedParts } from "#lib/time.js";
import { schoolNow } from "../school-time.js";
import { getSessionRules } from "../settings.js";
import { getSessionRoster, type RosterLeave } from "./roster.js";
import { lessonTimes } from "./session.js";

type Session = {
  id: number;
  sessionDate: Date;
  status: string;
  openedAt: Date;
  expiresAt: Date;
  eventId: number | null;
} & SessionSource;

/**
 * Guru yang membuka halaman (bukan Admin TU). Guru mapel bisa menandai izin yang tidak jelas (D-25) untuk siswa
 * kelas yang bukan kelas walinya; wali kelas langsung memutuskan di menu Izin.
 */
type TeacherViewer = { teacherId: number; homeroomClassIds: number[] };

export async function getSessionPageData(session: Session, viewer?: TeacherViewer) {
  const tz = config.timezone;
  const time = (d: Date) => formatTime(d, tz);
  const open = isSessionOpen(session);
  const times = lessonTimes(session, await getSessionRules());
  const roster = await getSessionRoster(session);
  const classes = sessionClasses(session);
  const canManual = canRecordManual(zonedParts(session.openedAt, tz).date, schoolNow().date);

  return {
    id: session.id,
    heading: sessionHeading(session),
    isEvent: !!session.event,
    /** D-28: absen harian wali kelas. */
    isDaily: sessionKind(session) === "HARIAN",
    eventId: session.eventId,
    open,
    date: formatDate(session.openedAt, tz),
    hours: sessionHours(session),
    // Batas Terlambat dihitung sampai detik (PU-04) dari jam mulai pelajaran, atau dari jam sesi dibuka jika guru
    // membukanya setelah pelajaran dimulai (D-24). Detiknya ikut ditampilkan.
    openedAt: formatTime(session.openedAt, tz, { seconds: true }),
    lateFrom: formatTime(times.lateFrom, tz, { seconds: times.lateFrom > times.start }),
    lateFromOpened: times.lateFrom > times.start,
    onTimeUntil: formatTime(times.onTimeUntil, tz, { seconds: times.lateFrom > times.start }),
    lateAfterMinutes: config.lateAfterMinutes,
    times: { end: time(times.end), checkoutOpensAt: time(times.opensAt), checkoutClosesAt: time(times.closesAt) },
    roster: {
      summary: roster.summary,
      rows: roster.rows.map(({ checkInAt, checkOutAt, leave, ...row }) => ({
        ...row,
        leave: canSeeLeave(row.classId, viewer, !!session.schedule) ? leave : null,
        concern: viewer && leave ? concernState(leave, row.classId, viewer, !!session.schedule) : null,
        checkIn: checkInAt ? time(checkInAt) : null,
        checkOut: checkOutAt ? time(checkOutAt) : null,
      })),
    },
    className: classLabel(classes),
    showClass: classes === null || classes.length > 1,
    /** MD-01: jika diisi, guru/admin bisa menandai kehadiran secara manual di sesi ini (hanya hari ini). */
    manual: canManual ? { defaultStatus: attendanceStatus(times.lateFrom, new Date(), config.lateAfterMinutes) } : null,
  };
}

/**
 * Alasan dan lampiran izin (D-25) terlihat oleh Admin TU, guru sesi pelajaran (ia mengajar kelas itu), dan wali kelas
 * siswa. Guru penanggung jawab kegiatan belum tentu mengajar siswanya, jadi hanya melihat statusnya.
 */
function canSeeLeave(classId: number | null, viewer: TeacherViewer | undefined, isLesson: boolean) {
  return !viewer || isLesson || (classId !== null && viewer.homeroomClassIds.includes(classId));
}

/** Apa yang bisa dilakukan guru ini terhadap izin di baris daftar hadir (D-25). */
function concernState(leave: RosterLeave, classId: number | null, viewer: TeacherViewer, isLesson: boolean) {
  if (classId !== null && viewer.homeroomClassIds.includes(classId)) return { kind: "homeroom" as const };
  // Hanya sesi pelajaran: guru kegiatan belum tentu mengajar kelas siswa.
  if (!isLesson || (leave.type !== "IZIN" && leave.type !== "SAKIT") || leave.status !== "PENDING") return null;
  const mine = leave.concerns.find((c) => c.teacherId === viewer.teacherId);
  return { kind: "teacher" as const, myNote: mine?.note ?? null };
}

export type SessionPageData = Awaited<ReturnType<typeof getSessionPageData>>;
