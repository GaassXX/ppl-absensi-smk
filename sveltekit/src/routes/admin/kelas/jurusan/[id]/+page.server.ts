// I4-03: ubah dan hapus jurusan (MG-09), dari src/app/admin/kelas/jurusan/[id]/page.tsx dan actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { majors } from "#lib/server/schema.js";
import { majorSchema } from "#lib/validation/academic.js";
import { classCount, duplicateCode, readMajorForm } from "../major.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findMajor = (id: number) => db.query.majors.findFirst({ where: { id }, extras: { classCount } });

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  return { major: found(await findMajor(requireId(params.id))) };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const majorId = requireId(params.id);
    const existing = await db.query.majors.findFirst({ where: { id: majorId } });
    if (!existing) return fail(404, { message: "Jurusan tidak ditemukan." } satisfies FormState);
    const formData = await request.formData();
    const parsed = majorSchema.safeParse(readMajorForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;

    try {
      await db.update(majors).set(v).where(eq(majors.id, majorId));
    } catch (error) {
      return duplicateCode(error, v.code, formData);
    }
    await logAudit({
      userId: admin.id,
      action: "MAJOR_UPDATE",
      entity: "majors",
      entityId: majorId,
      detail: { before: { code: existing.code, name: existing.name }, after: v },
    });
    // Nama kelas tidak ikut berubah otomatis: kelas lama tetap memakai nama yang sudah dipakai di rapor.
    setFlash(
      existing.code !== v.code
        ? `Jurusan ${v.code} (${v.name}) disimpan. Nama kelas yang sudah ada tetap memakai kode ${existing.code}; ubah lewat halaman Kelas jika perlu.`
        : `Jurusan ${v.code} (${v.name}) disimpan.`,
    );
    redirect(303, "/admin/kelas/jurusan");
  },

  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const majorId = requireId(params.id);
    const major = await findMajor(majorId);
    if (!major) return fail(404, { message: "Jurusan tidak ditemukan." } satisfies FormState);
    if (major.classCount > 0) {
      return fail(400, {
        message: `Jurusan ${major.code} sudah dipakai ${major.classCount} kelas, jadi tidak bisa dihapus.`,
      } satisfies FormState);
    }

    await db.delete(majors).where(eq(majors.id, majorId));
    await logAudit({
      userId: admin.id,
      action: "MAJOR_DELETE",
      entity: "majors",
      entityId: majorId,
      detail: { code: major.code, name: major.name },
    });
    setFlash(`Jurusan ${major.code} (${major.name}) dihapus.`);
    redirect(303, "/admin/kelas/jurusan");
  },
};
