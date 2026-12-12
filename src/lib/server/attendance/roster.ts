// Daftar kehadiran satu sesi (FR-13, MG-13), dari src/lib/attendance/roster.ts: semua siswa peserta sesi
// beserta statusnya. Peserta sesi pelajaran = siswa yang terdaftar di kelas jadwal pada tanggal sesi; peserta
// sesi kegiatan = siswa yang terdaftar di kelas yang terdampak pada tanggal itu (MD-09, iterasi 4).
// Pemanggil wajib sudah memanggil requireRole.
import { compareClassNames, enrolledOn, isoDate } from "#lib/academic.js";
import { locationFlags } from "#lib/attendance/geo.js";
import { isCheckoutMissing, rosterStatus, type RosterStatus } from "#lib/attendance/report-rules.js";
import { isSessionOpen } from "#lib/attendance/rules.js";
import { participantWhere, sessionClasses, type SessionSource } from "#lib/attendance/source.js";
import type { LeaveType } from "#lib/enums.js";
import { db } from "../db.js";

export type { RosterStatus } from "#lib/attendance/report-rules.js";

export type RosterRow = {
  studentId: number;
  nis: string;
  name: string;
  className: string;
  classId: number | null;
  status: RosterStatus;
  attendanceId: number | null;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  /** Hadir lewat QR tetapi tidak absen selesai sampai waktunya lewat. */
  checkoutMissing: boolean;
  /** Ditandai guru secara manual (MD-01). */
  manual: boolean;
  manualReason: string | null;
  /** Alasan lokasi absennya perlu dicek guru (I4-21), kosong jika wajar. */
  locationFlags: string[];
  /**
   * Jenis izin/sakit/dispensasi yang sudah disetujui untuk tanggal sesi, padahal siswa absen di sesi ini.
   * Siswa tetap dihitung hadir; guru hanya diberi tahu supaya bisa memastikan siswanya ada di kelas.
   */
  approvedLeave: LeaveType | null;
  /**
   * Izin/sakit/dispensasi yang berlaku di tanggal sesi untuk siswa yang tidak absen (D-25): alasan, lampiran, dan
   * catatan "izin tidak jelas" dari guru mapel, supaya guru tahu kenapa siswanya tidak hadir.
   */
  leave: RosterLeave | null;
};

export type RosterLeave = {
  id: number;
  type: LeaveType;
  status: "APPROVED" | "PENDING";
  reason: string;
  attachment: { id: number; mimeType: string; deletedAt: Date | null } | null;
  concerns: { teacherId: number; teacherName: string; note: string }[];
};

export async function getSessionRoster(
  session: { id: number; sessionDate: Date; status: string; expiresAt: Date } & SessionSource,
) {
  const open = isSessionOpen(session);
  const date = isoDate(session.sessionDate);
  const sessionDate = session.sessionDate;
  const classes = sessionClasses(session);

  const found = await db.query.students.findMany({
    where: participantWhere(classes, date),
    orderBy: { name: "asc" },
    columns: { id: true, nis: true, name: true },
    with: {
      enrollments: { where: enrolledOn(date), columns: {}, with: { class: { columns: { id: true, name: true } } }, limit: 1 },
      attendances: {
        where: { sessionId: session.id },
        columns: { id: true, status: true, checkInAt: true, checkOutAt: true, method: true, manualReason: true },
        with: { events: { columns: { latitude: true, longitude: true, accuracyM: true, distanceM: true } } },
      },
      leaveRequests: {
        where: { status: { in: ["APPROVED", "PENDING"] }, dateFrom: { lte: sessionDate }, dateTo: { gte: sessionDate } },
        columns: { id: true, type: true, status: true, reason: true },
        with: {
          attachment: { columns: { id: true, mimeType: true, deletedAt: true } },
          concerns: {
            columns: { teacherId: true, note: true },
            with: { teacher: { columns: { name: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });

  const students = found
    .map(({ enrollments, ...s }) => ({
      ...s,
      className: enrollments[0]?.class.name ?? "-",
      classId: enrollments[0]?.class.id ?? null,
    }))
    .sort((a, b) => compareClassNames(a.className, b.className) || a.name.localeCompare(b.name, "id"));

  const flags = locationFlags(students.map((s) => ({ id: s.id, locations: s.attendances[0]?.events ?? [] })));

  const rows: RosterRow[] = students.map((s) => {
    const attendance = s.attendances[0];
    const leave = s.leaveRequests.find((l) => l.status === "APPROVED") ?? s.leaveRequests.find((l) => l.status === "PENDING");
    const status = rosterStatus(attendance, leave);
    return {
      studentId: s.id,
      nis: s.nis,
      name: s.name,
      className: s.className,
      classId: s.classId,
      status,
      attendanceId: attendance?.id ?? null,
      checkInAt: attendance?.checkInAt ?? null,
      checkOutAt: attendance?.checkOutAt ?? null,
      checkoutMissing: isCheckoutMissing(attendance, open),
      manual: attendance?.method === "MANUAL",
      manualReason: attendance?.method === "MANUAL" ? attendance.manualReason : null,
      locationFlags: flags.get(s.id) ?? [],
      approvedLeave: attendance && leave?.status === "APPROVED" ? leave.type : null,
      leave:
        !attendance && leave
          ? {
              id: leave.id,
              type: leave.type,
              status: leave.status === "APPROVED" ? "APPROVED" : "PENDING",
              reason: leave.reason,
              attachment: leave.attachment ?? null,
              concerns: leave.concerns.map((c) => ({ teacherId: c.teacherId, teacherName: c.teacher.name, note: c.note })),
            }
          : null,
    };
  });

  const count = (status: RosterStatus) => rows.filter((r) => r.status === status).length;
  return {
    rows,
    summary: {
      total: rows.length,
      hadir: count("HADIR"),
      terlambat: count("TERLAMBAT"),
      izin: count("IZIN") + count("SAKIT"),
      dispensasi: count("DISPENSASI"),
      pkl: count("PKL"),
      // PU-10: izin yang masih menunggu dihitung terpisah, bukan "Belum absen"/"Tidak hadir".
      menunggu: count("MENUNGGU_IZIN"),
      belum: count("BELUM"),
      manual: rows.filter((r) => r.manual).length,
      sudahSelesai: rows.filter((r) => r.checkOutAt).length,
      // Absen manual tidak memiliki absen selesai, jadi tidak ikut dihitung di sini.
      qrPresent: rows.filter((r) => r.checkInAt && !r.manual).length,
      tidakSelesai: rows.filter((r) => r.checkoutMissing).length,
      lokasiDicek: rows.filter((r) => r.locationFlags.length > 0).length,
    },
  };
}

export type SessionRoster = Awaited<ReturnType<typeof getSessionRoster>>;
