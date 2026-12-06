// I4-03: tambah kelas (MG-11), dari src/app/admin/kelas/baru/page.tsx dan `createClass`.
import { fail, redirect } from "@sveltejs/kit";
import { GRADES, classNameFor, pickCurrent } from "#lib/academic.js";
import { invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { getAcademicYears } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { classes } from "#lib/server/schema.js";
import { classSchema } from "#lib/validation/academic.js";
import { checkClass, getClassFormData, readClassForm } from "../class.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const sp = url.searchParams;
  const [data, years] = await Promise.all([getClassFormData(), getAcademicYears()]);
  const current = pickCurrent(years, schoolNow().date);
  // Nilai awal: tahun ajaran dari daftar yang sedang dibuka, atau tahun ajaran berjalan.
  const requested = data.years.find((y) => String(y.value) === sp.get("tahun"));
  const yearId = requested?.value ?? current?.id ?? data.years[0]?.value ?? null;
  // Isian awal dari tautan lain (Kenaikan kelas): ?tingkat=12&jurusan=3&rombel=2&kembali=<id kelas asal>.
  const num = (v: string | null) => (v !== null && /^\d{1,3}$/.test(v) ? Number(v) : null);
  const grade = GRADES.find((g) => g === num(sp.get("tingkat"))) ?? null;
  const major =
    data.majors.find((m) => m.id === num(sp.get("jurusan"))) ?? (data.majors.length === 1 ? data.majors[0] : undefined);
  const section = num(sp.get("rombel")) || 1;
  const back = num(sp.get("kembali"));

  return {
    data,
    yearId,
    returnTo: back ? `kenaikan:${back}` : undefined,
    initial: yearId
      ? {
          academicYearId: yearId,
          grade,
          majorId: major?.id ?? null,
          section,
          name: grade && major ? classNameFor(grade, major.code, section) : "",
          homeroomTeacherId: null,
        }
      : null,
  };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = classSchema.safeParse(readClassForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;
    const checked = await checkClass(v, formData);
    if ("error" in checked) return fail(400, checked.error);

    const [cls] = await db
      .insert(classes)
      .values({
        academicYearId: v.academicYearId,
        grade: v.grade,
        majorId: v.majorId,
        section: v.section,
        name: v.name,
        homeroomTeacherId: v.homeroomTeacherId ?? null,
      })
      .returning({ id: classes.id });
    await logAudit({
      userId: admin.id,
      action: "CLASS_CREATE",
      entity: "classes",
      entityId: cls.id,
      detail: { ...v, academicYear: checked.year.name },
    });

    setFlash(
      `Kelas ${v.name} (tahun ajaran ${checked.year.name}) ditambahkan${checked.teacher ? ` dengan wali kelas ${checked.teacher.name}` : ", belum ada wali kelas"}.`,
    );
    // Dibuka dari halaman Kenaikan kelas: kembali ke kelas asal yang sedang diproses.
    const back = /^kenaikan:(\d+)$/.exec(String(formData.get("returnTo") ?? ""));
    if (back) redirect(303, `/admin/kelas/kenaikan/${back[1]}?ke=${v.academicYearId}`);
    redirect(303, `/admin/kelas?tahun=${v.academicYearId}`);
  },
};
