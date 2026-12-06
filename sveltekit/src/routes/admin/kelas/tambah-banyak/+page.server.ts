// I4-03: tambah beberapa kelas sekaligus (MG-11), dari src/app/admin/kelas/tambah-banyak/page.tsx dan
// `createClassesBulk` di src/app/admin/kelas/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { classNameFor, classNameKey, pickCurrent } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { isUniqueViolation } from "#lib/server/db-errors.js";
import { setFlash } from "#lib/server/flash.js";
import { getAcademicYearOptions, getAcademicYears, getMajors } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { classes } from "#lib/server/schema.js";
import { classBulkSchema } from "#lib/validation/academic.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const [years, allYears, majors, list] = await Promise.all([
    getAcademicYearOptions(),
    getAcademicYears(),
    getMajors(),
    db.query.classes.findMany({ columns: { name: true, academicYearId: true } }),
  ]);
  // Tanpa tahun ajaran atau jurusan, halaman Tambah Kelas sudah menjelaskan langkah sebelumnya.
  if (years.length === 0 || majors.length === 0) redirect(303, "/admin/kelas/baru");
  const current = pickCurrent(allYears, schoolNow().date);
  const yearId = years.find((y) => String(y.value) === url.searchParams.get("tahun"))?.value ?? current?.id ?? years[0].value;

  const existingByYear: Record<number, string[]> = {};
  for (const c of list) (existingByYear[c.academicYearId] ??= []).push(c.name);
  return { yearId, years, majors, existingByYear };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = classBulkSchema.safeParse({
      academicYearId: formData.get("academicYearId"),
      grade: formData.get("grade"),
      majorId: formData.get("majorId"),
      count: formData.get("count"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;

    const [year, major, existing] = await Promise.all([
      db.query.academicYears.findFirst({ where: { id: v.academicYearId }, columns: { name: true } }),
      db.query.majors.findFirst({ where: { id: v.majorId }, columns: { code: true } }),
      db.query.classes.findMany({ where: { academicYearId: v.academicYearId }, columns: { name: true } }),
    ]);
    if (!year) return fail(400, fieldError("academicYearId", "Tahun ajaran tidak ditemukan.", formData));
    if (!major) return fail(400, fieldError("majorId", "Jurusan tidak ditemukan.", formData));

    const taken = new Set(existing.map((c) => classNameKey(c.name)));
    const planned = Array.from({ length: v.count }, (_, i) => ({
      section: i + 1,
      name: classNameFor(v.grade, major.code, i + 1),
    }));
    const toCreate = planned.filter((c) => !taken.has(classNameKey(c.name)));
    const skipped = planned.filter((c) => taken.has(classNameKey(c.name)));
    if (toCreate.length === 0) {
      return fail(
        400,
        fieldError(
          "count",
          `Semua kelas (${planned.map((c) => c.name).join(", ")}) sudah ada di tahun ajaran ${year.name}.`,
          formData,
        ),
      );
    }

    try {
      // `createMany` Prisma menjadi satu `insert` dengan banyak baris.
      await db.insert(classes).values(
        toCreate.map((c) => ({
          academicYearId: v.academicYearId,
          grade: v.grade,
          majorId: v.majorId,
          section: c.section,
          name: c.name,
        })),
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        return fail(409, {
          message: "Sebagian kelas baru saja ditambahkan oleh pengguna lain. Muat ulang halaman lalu coba lagi.",
        } satisfies FormState);
      }
      throw error;
    }
    await logAudit({
      userId: admin.id,
      action: "CLASS_BULK_CREATE",
      entity: "classes",
      detail: { academicYear: year.name, created: toCreate.map((c) => c.name), skipped: skipped.map((c) => c.name) },
    });

    const skippedNote = skipped.length ? `\n${skipped.map((c) => c.name).join(", ")} sudah ada sehingga dilewati.` : "";
    setFlash(
      `${toCreate.length} kelas ditambahkan ke tahun ajaran ${year.name}: ${toCreate.map((c) => c.name).join(", ")}.${skippedNote}`,
    );
    redirect(303, `/admin/kelas?tahun=${v.academicYearId}`);
  },
};
