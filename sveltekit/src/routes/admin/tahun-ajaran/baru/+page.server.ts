// I4-02: tambah tahun ajaran (MG-11), dari src/app/admin/tahun-ajaran/baru/page.tsx dan `createAcademicYear`.
import { fail, redirect } from "@sveltejs/kit";
import { academicYearName, dbDate, startYearOf } from "#lib/academic.js";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { isUniqueViolation } from "#lib/server/db-errors.js";
import { setFlash } from "#lib/server/flash.js";
import { schoolNow } from "#lib/server/school-time.js";
import { academicYears, semesters } from "#lib/server/schema.js";
import { academicYearCreateSchema } from "#lib/validation/academic.js";
import { findOverlap, overlapMessage, readYearForm, semesterData, yearSummary } from "../academic-year.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const existing = (await db.query.academicYears.findMany({ columns: { name: true } }))
    .map((y) => startYearOf(y.name))
    .filter((y): y is number => y !== null);

  // Tahun ajaran berjalan menurut kalender: mulai Juli.
  const today = schoolNow().date;
  const thisSchoolYear = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) >= 7 ? 0 : 1);
  // Usulan: tahun setelah yang terakhir tersimpan, atau tahun ajaran berjalan jika belum ada.
  const suggested = existing.length ? Math.max(Math.max(...existing) + 1, thisSchoolYear) : thisSchoolYear;
  const options: number[] = [];
  for (let y = thisSchoolYear - 1; y <= suggested + 2; y++) if (!existing.includes(y)) options.push(y);
  return { suggested, options };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = academicYearCreateSchema.safeParse(readYearForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;
    const name = academicYearName(v.startYear);

    const overlap = await findOverlap(v);
    if (overlap) return fail(400, fieldError("startDate", overlapMessage(overlap), formData));

    let year;
    try {
      // Pengganti `semesters: { create: [...] }` bersarang di Prisma.
      year = await db.transaction(async (tx) => {
        const [year] = await tx
          .insert(academicYears)
          .values({ name, startDate: dbDate(v.startDate), endDate: dbDate(v.endDate) })
          .returning({ id: academicYears.id });
        await tx.insert(semesters).values(semesterData(v).map((s) => ({ academicYearId: year.id, ...s })));
        return year;
      });
    } catch (error) {
      if (isUniqueViolation(error, "academic_years_name_key")) {
        return fail(400, fieldError("startYear", `Tahun ajaran ${name} sudah ada.`, formData));
      }
      throw error;
    }

    await logAudit({
      userId: admin.id,
      action: "ACADEMIC_YEAR_CREATE",
      entity: "academic_years",
      entityId: year.id,
      detail: { name, ...v },
    });
    setFlash(`Tahun ajaran ${name} ditambahkan. ${yearSummary(v)}\nLangkah berikutnya: tambahkan kelas untuk tahun ajaran ini.`);
    redirect(303, "/admin/tahun-ajaran");
  },
};
