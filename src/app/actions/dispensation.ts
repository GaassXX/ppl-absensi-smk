"use server";

// MD-06: dispensasi untuk siswa yang mengikuti kegiatan sekolah. Berbeda dengan izin/sakit,
// dispensasi dibuat guru, wali kelas, atau Admin TU (bukan diajukan siswa), bisa untuk banyak
// siswa sekaligus, dan langsung disetujui sehingga siswa tidak dihitung alpa pada tanggal itu.
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { dateOnly, schoolNow } from "@/lib/attendance/server";
import {
  DISPENSATION_MAX_AHEAD_DAYS,
  DISPENSATION_MAX_DAYS,
  LEAVE_MAX_BACKDATE_DAYS,
  dispensationSchema,
} from "@/lib/validation/leave";

const DAY_MS = 24 * 60 * 60 * 1000;

function revalidateAll() {
  revalidatePath("/guru", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/siswa", "layout");
  revalidatePath("/orang-tua", "layout");
}

export async function createDispensation(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireRole("TEACHER", "ADMIN");

  const parsed = dispensationSchema.safeParse({
    dateFrom: formData.get("dateFrom"),
    dateTo: formData.get("dateTo"),
    reason: formData.get("reason"),
    studentIds: formData.getAll("studentIds"),
  });
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  const from = dateOnly(data.dateFrom);
  const to = dateOnly(data.dateTo);
  const today = dateOnly(schoolNow().date);
  if ((today.getTime() - from.getTime()) / DAY_MS > LEAVE_MAX_BACKDATE_DAYS) {
    return fieldError("dateFrom", `Dispensasi paling lambat dibuat ${LEAVE_MAX_BACKDATE_DAYS} hari setelah tanggal kegiatan.`, formData);
  }
  if ((from.getTime() - today.getTime()) / DAY_MS > DISPENSATION_MAX_AHEAD_DAYS) {
    return fieldError("dateFrom", `Dispensasi paling cepat dibuat ${DISPENSATION_MAX_AHEAD_DAYS} hari sebelumnya.`, formData);
  }
  if ((to.getTime() - from.getTime()) / DAY_MS + 1 > DISPENSATION_MAX_DAYS) {
    return fieldError("dateTo", `Satu dispensasi maksimal ${DISPENSATION_MAX_DAYS} hari.`, formData);
  }

  const ids = [...new Set(data.studentIds)];
  const students = await prisma.student.findMany({
    where: { id: { in: ids }, status: "AKTIF", user: { isActive: true } },
    select: { id: true, name: true, leaveRequests: { where: { status: { in: ["PENDING", "APPROVED"] }, dateFrom: { lte: to }, dateTo: { gte: from } }, select: { id: true } } },
  });
  if (students.length === 0) return fieldError("studentIds", "Siswa yang dipilih tidak ditemukan atau sudah nonaktif.", formData);

  // Siswa yang sudah punya izin/sakit/dispensasi di tanggal itu dilewati agar tidak tumpang tindih.
  const skipped = students.filter((s) => s.leaveRequests.length > 0);
  const targets = students.filter((s) => s.leaveRequests.length === 0);
  if (targets.length === 0) {
    return fieldError("studentIds", "Semua siswa yang dipilih sudah punya izin/sakit/dispensasi pada tanggal tersebut.", formData);
  }

  const now = new Date();
  await prisma.leaveRequest.createMany({
    data: targets.map((s) => ({
      studentId: s.id,
      type: "DISPENSASI" as const,
      dateFrom: from,
      dateTo: to,
      reason: data.reason,
      status: "APPROVED" as const,
      // DB-14: pembuat dicatat di created_by. Dispensasi langsung disetujui oleh pembuatnya.
      createdBy: user.id,
      reviewedBy: user.id,
      reviewedAt: now,
    })),
  });
  await logAudit({
    userId: user.id,
    action: "DISPENSATION_CREATE",
    entity: "leave_requests",
    detail: { studentIds: targets.map((s) => s.id), skipped: skipped.map((s) => s.id), dateFrom: data.dateFrom, dateTo: data.dateTo, reason: data.reason },
  });

  revalidateAll();
  const skippedText = skipped.length
    ? `\n${skipped.length} siswa dilewati karena sudah punya izin/sakit/dispensasi pada tanggal tersebut: ${skipped.map((s) => s.name).join(", ")}.`
    : "";
  return { success: true, message: `Dispensasi dibuat untuk ${targets.length} siswa.${skippedText}`, values: {} };
}

/** Membatalkan dispensasi yang salah input. Hanya pembuatnya atau Admin TU. */
export async function cancelDispensation(leaveId: number): Promise<FormState> {
  const user = await requireRole("TEACHER", "ADMIN");
  const leave = await prisma.leaveRequest.findUnique({ where: { id: leaveId }, include: { student: { select: { nis: true } } } });
  if (!leave || leave.type !== "DISPENSASI") return { message: "Dispensasi tidak ditemukan." };
  if (user.role !== "ADMIN" && leave.createdBy !== user.id) return { message: "Hanya pembuat dispensasi atau Admin TU yang bisa membatalkan." };

  await prisma.leaveRequest.delete({ where: { id: leaveId } });
  await logAudit({
    userId: user.id,
    action: "DISPENSATION_CANCEL",
    entity: "leave_requests",
    entityId: leaveId,
    detail: { studentId: leave.studentId, nis: leave.student.nis, dateFrom: leave.dateFrom.toISOString().slice(0, 10), dateTo: leave.dateTo.toISOString().slice(0, 10), reason: leave.reason },
  });
  revalidateAll();
  return { success: true, message: "Dispensasi dibatalkan." };
}
