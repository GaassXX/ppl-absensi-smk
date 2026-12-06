// I4-04: tambah mapel (MG-09), dari `createSubject` di src/app/admin/mapel/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { subjectNameKey } from "#lib/academic.js";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { isUniqueViolation } from "#lib/server/db-errors.js";
import { setFlash } from "#lib/server/flash.js";
import { subjects } from "#lib/server/schema.js";
import { SUBJECT_GROUP_LABEL, subjectSchema } from "#lib/validation/academic.js";
import { duplicateMessage, duplicateSubject, readSubjectForm } from "../subject.server.js";
import type { Actions } from "./$types";

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = subjectSchema.safeParse(readSubjectForm(formData, true));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;

    const existing = await duplicateSubject(v.name);
    if (existing) return fail(400, fieldError("name", duplicateMessage(existing), formData));

    let subject;
    try {
      [subject] = await db
        .insert(subjects)
        .values({ name: v.name, nameKey: subjectNameKey(v.name), code: v.code ?? null, group: v.group })
        .returning({ id: subjects.id });
    } catch (error) {
      // Dua admin menyimpan nama yang sama bersamaan: yang kedua kalah oleh unique name_key.
      if (isUniqueViolation(error)) return fail(400, fieldError("name", `Mapel "${v.name}" sudah ada.`, formData));
      throw error;
    }
    await logAudit({ userId: admin.id, action: "SUBJECT_CREATE", entity: "subjects", entityId: subject.id, detail: v });
    setFlash(`Mapel ${v.name} (${SUBJECT_GROUP_LABEL[v.group]}) ditambahkan dan bisa dipilih di form jadwal.`);
    redirect(303, "/admin/mapel");
  },
};
