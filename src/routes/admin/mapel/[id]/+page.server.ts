// I4-04: ubah dan hapus mapel (MG-09), dari src/app/admin/mapel/[id]/page.tsx dan actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { subjectNameKey } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { schedules, subjects } from "#lib/server/schema.js";
import { subjectSchema } from "#lib/validation/academic.js";
import { duplicateMessage, duplicateSubject, readSubjectForm } from "../subject.server.js";
import type { Actions, PageServerLoad } from "./$types";

function findSubject(id: number) {
  return db.query.subjects.findFirst({
    where: { id },
    extras: { scheduleCount: (t) => db.$count(schedules, eq(schedules.subjectId, t.id)) },
  });
}

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  return { subject: found(await findSubject(requireId(params.id))) };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const subjectId = requireId(params.id);
    const before = await db.query.subjects.findFirst({ where: { id: subjectId } });
    if (!before) return fail(404, { message: "Mapel tidak ditemukan." } satisfies FormState);
    const formData = await request.formData();
    const parsed = subjectSchema.safeParse(readSubjectForm(formData, false));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;

    const existing = await duplicateSubject(v.name, subjectId);
    if (existing) return fail(400, fieldError("name", duplicateMessage(existing), formData));

    await db
      .update(subjects)
      .set({ name: v.name, nameKey: subjectNameKey(v.name), code: v.code ?? null, group: v.group, isActive: v.isActive })
      .where(eq(subjects.id, subjectId));
    await logAudit({
      userId: admin.id,
      action: "SUBJECT_UPDATE",
      entity: "subjects",
      entityId: subjectId,
      detail: { before: { name: before.name, code: before.code, group: before.group, isActive: before.isActive }, after: v },
    });
    const status =
      before.isActive === v.isActive
        ? ""
        : v.isActive
          ? " Mapel aktif lagi dan bisa dipilih di form jadwal."
          : " Mapel dinonaktifkan dan tidak muncul lagi di form jadwal; jadwal yang sudah ada tetap berjalan.";
    setFlash(`Mapel ${v.name} disimpan.${status}`);
    redirect(303, "/admin/mapel");
  },

  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const subjectId = requireId(params.id);
    const subject = await findSubject(subjectId);
    if (!subject) return fail(404, { message: "Mapel tidak ditemukan." } satisfies FormState);
    if (subject.scheduleCount > 0) {
      return fail(400, {
        message: `Mapel ${subject.name} dipakai ${subject.scheduleCount} jadwal, jadi tidak bisa dihapus. Nonaktifkan saja lewat form di atas.`,
      } satisfies FormState);
    }

    await db.delete(subjects).where(eq(subjects.id, subjectId));
    await logAudit({
      userId: admin.id,
      action: "SUBJECT_DELETE",
      entity: "subjects",
      entityId: subjectId,
      detail: { name: subject.name },
    });
    setFlash(`Mapel ${subject.name} dihapus.`);
    redirect(303, "/admin/mapel");
  },
};
