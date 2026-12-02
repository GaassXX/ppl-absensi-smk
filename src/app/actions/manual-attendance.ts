"use server";

// MD-01: guru pemilik sesi (atau Admin TU) menandai kehadiran siswa secara manual jika QR Code,
// kamera, GPS, atau HP siswa bermasalah. Hanya pada hari yang sama dengan sesi. Absen manual
// tidak memiliki koordinat (tanpa attendance_events), diberi tanda "Manual" di laporan, dan
// selalu dicatat di audit log agar penyalahgunaan bisa ditelusuri.
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { requireRole, type CurrentUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { config } from "@/lib/config";
import { invalidForm, type FormState } from "@/lib/forms";
import { zonedParts } from "@/lib/time";
import { manualAttendanceSchema } from "@/lib/validation/attendance";
import { canRecordManual } from "@/lib/attendance/rules";
import { schoolNow } from "@/lib/attendance/server";
import { includesClass, sessionClasses } from "@/lib/attendance/source";

/** Sesi yang boleh diubah pengguna ini: Admin TU semua sesi, guru hanya sesinya sendiri. */
async function manageableSession(user: CurrentUser, sessionId: number) {
  const session = await prisma.attendanceSession.findUnique({
    where: { id: sessionId },
    include: { schedule: true, event: true, teacher: { select: { userId: true } } },
  });
  if (!session) return { error: "Sesi tidak ditemukan." } as const;
  if (user.role !== "ADMIN" && session.teacher.userId !== user.id) return { error: "Anda bukan guru pemilik sesi ini." } as const;
  if (!canRecordManual(zonedParts(session.openedAt, config.timezone).date, schoolNow().date)) {
    return { error: "Absen manual hanya bisa dilakukan pada hari yang sama dengan sesi." } as const;
  }
  return { session } as const;
}

function revalidateRoster(sessionId: number) {
  revalidatePath(`/guru/sesi/${sessionId}`);
  revalidatePath(`/admin/sesi/${sessionId}`);
  revalidatePath("/guru");
  revalidatePath("/admin");
}

export async function recordManualAttendance(sessionId: number, studentId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("TEACHER", "ADMIN");

  const parsed = manualAttendanceSchema.safeParse({ status: formData.get("status"), reason: formData.get("reason") });
  if (!parsed.success) return invalidForm(parsed.error, formData);

  const result = await manageableSession(user, sessionId);
  if ("error" in result) {
    await logAudit({ userId: user.id, action: "ATTENDANCE_MANUAL_REJECTED", entity: "attendance_sessions", entityId: sessionId, detail: { studentId, reason: result.error } });
    return { message: result.error };
  }
  const { session } = result;

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, nis: true, name: true, className: true, user: { select: { isActive: true } } },
  });
  if (!student || !student.user.isActive || !includesClass(sessionClasses(session), student.className)) {
    return { message: "Siswa tidak terdaftar di sesi ini." };
  }

  try {
    const attendance = await prisma.attendance.create({
      data: {
        sessionId,
        studentId,
        checkInAt: new Date(), // waktu server saat ditandai (NFR-03)
        status: parsed.data.status,
        method: "MANUAL",
        manualReason: parsed.data.reason,
      },
    });
    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_MANUAL",
      entity: "attendance",
      entityId: attendance.id,
      detail: { sessionId, studentId, nis: student.nis, status: parsed.data.status, reason: parsed.data.reason },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { message: `${student.name} sudah tercatat hadir di sesi ini.` };
    }
    throw error;
  }

  revalidateRoster(sessionId);
  return { success: true, message: `${student.name} ditandai ${parsed.data.status === "HADIR" ? "Hadir" : "Terlambat"} (manual).` };
}

/** Membatalkan absen manual yang salah input. Absen lewat QR tidak bisa dibatalkan dari sini. */
export async function cancelManualAttendance(attendanceId: number): Promise<FormState> {
  const user = await requireRole("TEACHER", "ADMIN");

  const attendance = await prisma.attendance.findUnique({
    where: { id: attendanceId },
    select: { id: true, sessionId: true, method: true, status: true, manualReason: true, student: { select: { id: true, nis: true, name: true } } },
  });
  if (!attendance || attendance.method !== "MANUAL") return { message: "Absen manual tidak ditemukan." };

  const result = await manageableSession(user, attendance.sessionId);
  if ("error" in result) return { message: result.error };

  await prisma.attendance.delete({ where: { id: attendance.id } });
  await logAudit({
    userId: user.id,
    action: "ATTENDANCE_MANUAL_CANCEL",
    entity: "attendance",
    entityId: attendance.id,
    detail: { sessionId: attendance.sessionId, studentId: attendance.student.id, nis: attendance.student.nis, status: attendance.status, reason: attendance.manualReason },
  });

  revalidateRoster(attendance.sessionId);
  return { success: true, message: `Absen manual ${attendance.student.name} dibatalkan.` };
}
