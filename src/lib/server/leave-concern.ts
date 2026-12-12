// D-25 (permintaan 13 Desember 2026): guru mapel menandai izin/sakit yang masih menunggu sebagai "tidak jelas".
// Guru mapel tidak menyetujui atau menolak sendiri, karena izin berlaku per tanggal (bukan per pelajaran) dan dua guru
// bisa memutuskan berbeda. Catatannya tampil di halaman konfirmasi wali kelas, yang tetap memutuskan.
//
// Dipakai action `concern` dan `cancelConcern` di /guru/sesi/[id]. Pemanggil wajib sudah memanggil requireTeacher.
import { fail } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { isoDate } from "#lib/academic.js";
import { invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { leaveConcernSchema } from "#lib/validation/leave.js";
import { logAudit } from "./audit.js";
import type { CurrentUser } from "./auth.js";
import { db } from "./db.js";
import { teachesClass } from "./homeroom.js";
import { getStudentClassOn } from "./queries/academic.js";
import { leaveConcerns, leaveRequests } from "./schema.js";

const NOT_FOUND = { message: "Pengajuan tidak ditemukan." } satisfies FormState;

/** Pengajuan izin/sakit yang boleh diberi catatan oleh guru ini: guru mengajar kelas siswa pada tanggal izin. */
async function findConcernTarget(userId: number, leaveId: number) {
  const leave = await db.query.leaveRequests.findFirst({
    where: { id: leaveId },
    columns: { id: true, type: true, status: true, studentId: true, dateFrom: true },
  });
  if (!leave || (leave.type !== "IZIN" && leave.type !== "SAKIT")) return null;
  const date = isoDate(leave.dateFrom);
  const cls = await getStudentClassOn(leave.studentId, date);
  if (!cls || !(await teachesClass(userId, cls.id, date))) return null;
  return leave;
}

export async function saveLeaveConcern(user: CurrentUser, teacherId: number, formData: FormData) {
  const parsed = leaveConcernSchema.safeParse({ leaveId: formData.get("leaveId"), note: formData.get("note") });
  if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
  const { leaveId, note } = parsed.data;

  if (!(await findConcernTarget(user.id, leaveId))) return fail(404, NOT_FOUND);

  // Pengajuan dikunci selama catatan disimpan, supaya catatan tidak masuk tepat setelah wali kelas memutuskan.
  const saved = await db.transaction(async (tx) => {
    const [pending] = await tx
      .select({ id: leaveRequests.id })
      .from(leaveRequests)
      .where(and(eq(leaveRequests.id, leaveId), eq(leaveRequests.status, "PENDING")))
      .for("update");
    if (!pending) return false;
    await tx
      .insert(leaveConcerns)
      .values({ leaveRequestId: leaveId, teacherId, note })
      .onConflictDoUpdate({
        target: [leaveConcerns.leaveRequestId, leaveConcerns.teacherId],
        set: { note, createdAt: new Date() },
      });
    return true;
  });
  if (!saved) {
    return fail(400, { message: "Pengajuan ini sudah diputuskan wali kelas atau dibatalkan siswa." } satisfies FormState);
  }

  await logAudit({ userId: user.id, action: "LEAVE_CONCERN", entity: "leave_requests", entityId: leaveId, detail: { note } });
  return { success: true, message: "Catatan dikirim ke wali kelas." } satisfies FormState;
}

export async function cancelLeaveConcern(user: CurrentUser, teacherId: number, formData: FormData) {
  const leaveId = parseId(String(formData.get("leaveId") ?? ""));
  if (!leaveId) return fail(400, NOT_FOUND);
  const removed = await db
    .delete(leaveConcerns)
    .where(and(eq(leaveConcerns.leaveRequestId, leaveId), eq(leaveConcerns.teacherId, teacherId)))
    .returning({ id: leaveConcerns.id });
  if (removed.length === 0) return { success: true, message: "Catatan sudah tidak ada." } satisfies FormState;

  await logAudit({ userId: user.id, action: "LEAVE_CONCERN_CANCEL", entity: "leave_requests", entityId: leaveId });
  return { success: true, message: "Catatan dibatalkan." } satisfies FormState;
}
