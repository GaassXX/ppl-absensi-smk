// I4-03: daftar dan tambah jurusan (MG-09), dari src/app/admin/kelas/jurusan/page.tsx dan `createMajor`.
// Jurusan jarang berubah, jadi dikelola di bawah menu Kelas.
import { fail } from "@sveltejs/kit";
import { invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { majors } from "#lib/server/schema.js";
import { majorSchema } from "#lib/validation/academic.js";
import { classCount, duplicateCode, readMajorForm } from "./major.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  return { majors: await db.query.majors.findMany({ orderBy: { code: "asc" }, extras: { classCount } }) };
};

export const actions: Actions = {
  /** Tambah jurusan dari form di halaman daftar; form dikosongkan setelah berhasil. */
  create: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = majorSchema.safeParse(readMajorForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;

    let major;
    try {
      [major] = await db.insert(majors).values(v).returning({ id: majors.id });
    } catch (error) {
      return duplicateCode(error, v.code, formData);
    }
    await logAudit({ userId: admin.id, action: "MAJOR_CREATE", entity: "majors", entityId: major.id, detail: v });
    return { success: true, message: `Jurusan ${v.code} (${v.name}) ditambahkan.` } satisfies FormState;
  },
};
