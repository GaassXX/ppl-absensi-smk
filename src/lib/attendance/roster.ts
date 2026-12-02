// Daftar kehadiran satu sesi (FR-13): semua siswa aktif peserta sesi beserta statusnya.
// Peserta sesi pelajaran = kelas pada jadwal; peserta sesi kegiatan = kelas yang terdampak (MD-09).
import "server-only";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";
import { zonedParts } from "@/lib/time";
import { dateOnly, isSessionOpen } from "./server";
import { isCheckoutMissing, rosterStatus, type RosterStatus } from "./report-rules";
import { sessionClasses, studentClassFilter, type SessionSource } from "./source";

export type { RosterStatus } from "./report-rules";

export type RosterRow = {
  studentId: number;
  nis: string;
  name: string;
  className: string;
  status: RosterStatus;
  attendanceId: number | null;
  checkInAt: Date | null;
  checkOutAt: Date | null;
  /** Hadir lewat QR tetapi tidak absen selesai sampai waktunya lewat. */
  checkoutMissing: boolean;
  /** Ditandai guru secara manual (MD-01). */
  manual: boolean;
  manualReason: string | null;
};

export async function getSessionRoster(
  session: { id: number; openedAt: Date; status: string; expiresAt: Date } & SessionSource,
) {
  const open = isSessionOpen(session);
  const sessionDate = dateOnly(zonedParts(session.openedAt, config.timezone).date);
  const classes = sessionClasses(session);

  const students = await prisma.student.findMany({
    where: { ...studentClassFilter(classes), user: { isActive: true } },
    orderBy: [{ className: "asc" }, { name: "asc" }],
    select: {
      id: true,
      nis: true,
      name: true,
      className: true,
      attendances: {
        where: { sessionId: session.id },
        select: { id: true, status: true, checkInAt: true, checkOutAt: true, method: true, manualReason: true },
      },
      leaveRequests: {
        where: { status: { in: ["APPROVED", "PENDING"] }, dateFrom: { lte: sessionDate }, dateTo: { gte: sessionDate } },
        select: { type: true, status: true },
      },
    },
  });

  const rows: RosterRow[] = students.map((s) => {
    const attendance = s.attendances[0];
    const leave = s.leaveRequests.find((l) => l.status === "APPROVED") ?? s.leaveRequests.find((l) => l.status === "PENDING");
    const status = rosterStatus(attendance, leave);
    return {
      studentId: s.id,
      nis: s.nis,
      name: s.name,
      className: s.className,
      status,
      attendanceId: attendance?.id ?? null,
      checkInAt: attendance?.checkInAt ?? null,
      checkOutAt: attendance?.checkOutAt ?? null,
      checkoutMissing: isCheckoutMissing(attendance, open),
      manual: attendance?.method === "MANUAL",
      manualReason: attendance?.method === "MANUAL" ? attendance.manualReason : null,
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
      // PU-10: izin yang masih menunggu dihitung terpisah, bukan "Belum absen"/"Tidak hadir".
      menunggu: count("MENUNGGU_IZIN"),
      belum: count("BELUM"),
      manual: rows.filter((r) => r.manual).length,
      sudahSelesai: rows.filter((r) => r.checkOutAt).length,
      // Absen manual tidak memiliki absen selesai, jadi tidak ikut dihitung di sini.
      qrPresent: rows.filter((r) => r.checkInAt && !r.manual).length,
      tidakSelesai: rows.filter((r) => r.checkoutMissing).length,
    },
  };
}
