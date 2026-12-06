// MD-01 (MG-13), dari src/app/actions/manual-attendance.ts: guru pemilik sesi (atau Admin TU) menandai
// kehadiran siswa secara manual jika QR Code, kamera, GPS, atau HP siswa bermasalah. Hanya pada hari yang
// sama dengan sesi. Absen manual tidak memiliki koordinat (tanpa attendance_events), diberi tanda "Manual"
// di laporan, dan selalu dicatat di audit log agar penyalahgunaan bisa ditelusuri.
//
// Dipakai action `manual` dan `cancelManual` di /guru/sesi/[id] dan /admin/sesi/[id]. Server Action lama
// menerima id sesi dan id siswa lewat `.bind()`; di sini id sesi dari alamat halaman, id siswa dan id absen dari
// isian tersembunyi. Keduanya tetap diperiksa di server, sama seperti dulu. Pemanggil wajib sudah memanggil
// requireRole, lalu meneruskan penggunanya ke sini.
import { fail } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { isoDate } from "#lib/academic.js";
import { canRecordManual } from "#lib/attendance/rules.js";
import { SESSION_SOURCE_WITH, participantWhere, sessionClasses } from "#lib/attendance/source.js";
import { invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { manualAttendanceSchema } from "#lib/validation/attendance.js";
import { logAudit } from "../audit.js";
import type { CurrentUser } from "../auth.js";
import { db } from "../db.js";
import { isUniqueViolation } from "../db-errors.js";
import { attendance } from "../schema.js";
import { schoolNow } from "../school-time.js";

/** Sesi yang boleh diubah pengguna ini: Admin TU semua sesi, guru hanya sesinya sendiri. */
async function manageableSession(user: CurrentUser, sessionId: number) {
  const session = await db.query.attendanceSessions.findFirst({
    where: { id: sessionId },
    with: { ...SESSION_SOURCE_WITH, teacher: { columns: { userId: true } } },
  });
  if (!session) return { error: "Sesi tidak ditemukan." } as const;
  if (user.role !== "ADMIN" && session.teacher.userId !== user.id) return { error: "Anda bukan guru pemilik sesi ini." } as const;
  if (!canRecordManual(isoDate(session.sessionDate), schoolNow().date)) {
    return { error: "Absen manual hanya bisa dilakukan pada hari yang sama dengan sesi." } as const;
  }
  return { session } as const;
}

export async function recordManualAttendance(user: CurrentUser, sessionId: number, formData: FormData) {
  const studentId = parseId(String(formData.get("studentId") ?? ""));
  const parsed = manualAttendanceSchema.safeParse({ status: formData.get("status"), reason: formData.get("reason") });
  if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));

  const result = await manageableSession(user, sessionId);
  if ("error" in result) {
    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_MANUAL_REJECTED",
      entity: "attendance_sessions",
      entityId: sessionId,
      detail: { studentId, reason: result.error },
    });
    return fail(400, { message: result.error } satisfies FormState);
  }
  const { session } = result;

  // Peserta sesi: siswa yang pada tanggal sesi terdaftar di kelas peserta.
  const student = studentId
    ? await db.query.students.findFirst({
        where: { id: studentId, ...participantWhere(sessionClasses(session), isoDate(session.sessionDate)) },
        columns: { id: true, nis: true, name: true },
      })
    : undefined;
  if (!student) return fail(400, { message: "Siswa tidak terdaftar di kelas peserta sesi ini." } satisfies FormState);

  try {
    const [created] = await db
      .insert(attendance)
      .values({
        sessionId,
        studentId: student.id,
        checkInAt: new Date(), // waktu server saat ditandai (NFR-03)
        status: parsed.data.status,
        method: "MANUAL",
        manualReason: parsed.data.reason,
      })
      .returning({ id: attendance.id });
    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_MANUAL",
      entity: "attendance",
      entityId: created.id,
      detail: { sessionId, studentId: student.id, nis: student.nis, status: parsed.data.status, reason: parsed.data.reason },
    });
  } catch (error) {
    if (isUniqueViolation(error, "attendance_session_id_student_id_key")) {
      return fail(400, { message: `${student.name} sudah tercatat hadir di sesi ini.` } satisfies FormState);
    }
    throw error;
  }

  return {
    success: true,
    message: `${student.name} ditandai ${parsed.data.status === "HADIR" ? "Hadir" : "Terlambat"} (manual).`,
  } satisfies FormState;
}

/** Membatalkan absen manual yang salah input. Absen lewat QR tidak bisa dibatalkan dari sini. */
export async function cancelManualAttendance(user: CurrentUser, formData: FormData) {
  const attendanceId = parseId(String(formData.get("attendanceId") ?? ""));
  const record = attendanceId
    ? await db.query.attendance.findFirst({
        where: { id: attendanceId },
        columns: { id: true, sessionId: true, method: true, status: true, manualReason: true },
        with: { student: { columns: { id: true, nis: true, name: true } } },
      })
    : undefined;
  if (!record || record.method !== "MANUAL") return fail(400, { message: "Absen manual tidak ditemukan." } satisfies FormState);

  const result = await manageableSession(user, record.sessionId);
  if ("error" in result) return fail(400, { message: result.error } satisfies FormState);

  await db.delete(attendance).where(eq(attendance.id, record.id));
  await logAudit({
    userId: user.id,
    action: "ATTENDANCE_MANUAL_CANCEL",
    entity: "attendance",
    entityId: record.id,
    detail: {
      sessionId: record.sessionId,
      studentId: record.student.id,
      nis: record.student.nis,
      status: record.status,
      reason: record.manualReason,
    },
  });

  return { success: true, message: `Absen manual ${record.student.name} dibatalkan.` } satisfies FormState;
}
