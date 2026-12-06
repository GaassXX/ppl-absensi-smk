// FR-11: pengajuan izin/sakit oleh siswa (MG-14), dari src/app/siswa/izin/page.tsx dan actions.ts.
// Pengajuan dikonfirmasi wali kelas dari kelas siswa hari ini; jika kelas belum punya wali kelas, Admin TU (MD-05).
import { fail } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { dbDate } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getHomeroomTeacher } from "#lib/server/homeroom.js";
import { found } from "#lib/server/params.js";
import { getStudentClassOn } from "#lib/server/queries/academic.js";
import { leaveRequests } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { LEAVE_MAX_BACKDATE_DAYS, LEAVE_MAX_DAYS, leaveSchema } from "#lib/validation/leave.js";
import type { Actions, PageServerLoad } from "./$types";

const DAY_MS = 24 * 60 * 60 * 1000;

async function requireStudent(locals: App.Locals) {
  const user = requireRole(locals, "STUDENT");
  const student = found(await db.query.students.findFirst({ where: { userId: user.id }, columns: { id: true } }));
  return { user, studentId: student.id };
}

/** Wali kelas siswa hari ini, atau `null` jika kelasnya belum punya wali kelas. */
async function homeroomOf(studentId: number, date?: string) {
  const studentClass = await getStudentClassOn(studentId, date);
  return studentClass ? getHomeroomTeacher(studentClass.id) : null;
}

export const load: PageServerLoad = async ({ locals }) => {
  const { studentId } = await requireStudent(locals);
  const today = schoolNow().date;
  const [leaves, homeroom] = await Promise.all([
    db.query.leaveRequests.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      limit: 30,
      columns: { id: true, type: true, status: true, dateFrom: true, dateTo: true, reason: true },
    }),
    homeroomOf(studentId, today),
  ]);
  return {
    today,
    leaves,
    homeroom: homeroom ? { name: homeroom.name, isActive: homeroom.user.isActive } : null,
  };
};

export const actions: Actions = {
  create: async ({ locals, request }) => {
    const { user, studentId } = await requireStudent(locals);
    const formData = await request.formData();

    const parsed = leaveSchema.safeParse({
      type: formData.get("type"),
      dateFrom: formData.get("dateFrom"),
      dateTo: formData.get("dateTo"),
      reason: formData.get("reason"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const from = dbDate(data.dateFrom);
    const to = dbDate(data.dateTo);
    const today = dbDate(schoolNow().date);

    if ((today.getTime() - from.getTime()) / DAY_MS > LEAVE_MAX_BACKDATE_DAYS) {
      return fail(
        400,
        fieldError("dateFrom", `Pengajuan paling lambat ${LEAVE_MAX_BACKDATE_DAYS} hari setelah tanggal izin.`, formData),
      );
    }
    if ((from.getTime() - today.getTime()) / DAY_MS > 30) {
      return fail(400, fieldError("dateFrom", "Pengajuan paling cepat 30 hari sebelumnya.", formData));
    }
    if ((to.getTime() - from.getTime()) / DAY_MS + 1 > LEAVE_MAX_DAYS) {
      return fail(400, fieldError("dateTo", `Satu pengajuan maksimal ${LEAVE_MAX_DAYS} hari.`, formData));
    }

    const overlap = await db.query.leaveRequests.findFirst({
      where: { studentId, status: { in: ["PENDING", "APPROVED"] }, dateFrom: { lte: to }, dateTo: { gte: from } },
      columns: { type: true },
    });
    if (overlap) {
      return fail(
        400,
        fieldError(
          "dateFrom",
          overlap.type === "DISPENSASI"
            ? "Anda sudah mendapat dispensasi pada tanggal tersebut."
            : "Sudah ada pengajuan lain yang menunggu atau disetujui pada tanggal tersebut.",
          formData,
        ),
      );
    }

    const [leave] = await db
      .insert(leaveRequests)
      .values({ studentId, type: data.type, dateFrom: from, dateTo: to, reason: data.reason, createdBy: user.id })
      .returning({ id: leaveRequests.id });
    await logAudit({
      userId: user.id,
      action: "LEAVE_CREATE",
      entity: "leave_requests",
      entityId: leave.id,
      detail: { type: data.type, dateFrom: data.dateFrom, dateTo: data.dateTo },
    });

    // MD-05: wali kelas yang mengonfirmasi; jika kelas belum punya wali kelas, Admin TU.
    const homeroom = await homeroomOf(studentId);
    const reviewer = homeroom?.user.isActive ? `wali kelas (${homeroom.name})` : "Admin TU";
    return { success: true, message: `Pengajuan terkirim dan menunggu konfirmasi ${reviewer}.` } satisfies FormState;
  },

  cancel: async ({ locals, request }) => {
    const { user, studentId } = await requireStudent(locals);
    const leaveId = parseId(String((await request.formData()).get("leaveId") ?? ""));
    const leave = leaveId
      ? await db.query.leaveRequests.findFirst({ where: { id: leaveId }, columns: { id: true, studentId: true, status: true } })
      : undefined;
    if (!leave || leave.studentId !== studentId) return fail(400, { message: "Pengajuan tidak ditemukan." } satisfies FormState);
    if (leave.status !== "PENDING") {
      return fail(400, { message: "Pengajuan yang sudah diproses tidak bisa dibatalkan." } satisfies FormState);
    }

    await db.delete(leaveRequests).where(eq(leaveRequests.id, leave.id));
    await logAudit({ userId: user.id, action: "LEAVE_CANCEL", entity: "leave_requests", entityId: leave.id });
    return { success: true, message: "Pengajuan dibatalkan." } satisfies FormState;
  },
};
