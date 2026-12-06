// I4-03: ubah dan hapus kelas (MG-11), dari src/app/admin/kelas/[id]/page.tsx, `updateClass`, dan `deleteClass`.
import { fail, redirect } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { pickCurrent } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { enrollmentCoversSql, getAcademicYears } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { classEnrollments, classes, schedules, schoolEventClasses } from "#lib/server/schema.js";
import { classSchema } from "#lib/validation/academic.js";
import { checkClass, getClassFormData, readClassForm } from "../class.server.js";
import type { Actions, PageServerLoad } from "./$types";

/** Kelas beserta jumlah riwayat siswa, jadwal, dan kegiatan kalender (pengganti `_count` tiga relasi). */
const findClass = (id: number) =>
  db.query.classes.findFirst({
    where: { id },
    with: { academicYear: { columns: { name: true } }, homeroomTeacher: { columns: { name: true } } },
    extras: {
      enrollmentCount: (t) => db.$count(classEnrollments, eq(classEnrollments.classId, t.id)),
      scheduleCount: (t) => db.$count(schedules, eq(schedules.classId, t.id)),
      eventCount: (t) => db.$count(schoolEventClasses, eq(schoolEventClasses.classId, t.id)),
    },
  });

const isUsed = (c: { enrollmentCount: number; scheduleCount: number; eventCount: number }) =>
  c.enrollmentCount + c.scheduleCount + c.eventCount > 0;

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const cls = found(await findClass(id));
  const [data, years, studentsNow] = await Promise.all([
    getClassFormData(id),
    getAcademicYears(),
    db.$count(classEnrollments, and(eq(classEnrollments.classId, id), enrollmentCoversSql(schoolNow().date))),
  ]);
  return {
    cls: {
      id,
      name: cls.name,
      academicYearId: cls.academicYearId,
      academicYearName: cls.academicYear.name,
      enrollmentCount: cls.enrollmentCount,
      scheduleCount: cls.scheduleCount,
      eventCount: cls.eventCount,
      used: isUsed(cls),
    },
    initial: {
      academicYearId: cls.academicYearId,
      grade: cls.grade,
      majorId: cls.majorId,
      section: cls.section,
      name: cls.name,
      homeroomTeacherId: cls.homeroomTeacherId,
    },
    data,
    studentsNow,
    isCurrentYear: pickCurrent(years, schoolNow().date)?.id === cls.academicYearId,
  };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const classId = requireId(params.id);
    const existing = await findClass(classId);
    if (!existing) return fail(404, { message: "Kelas tidak ditemukan." } satisfies FormState);

    const formData = await request.formData();
    const parsed = classSchema.safeParse(readClassForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;
    if (isUsed(existing) && v.academicYearId !== existing.academicYearId) {
      return fail(
        400,
        fieldError(
          "academicYearId",
          "Kelas yang sudah punya siswa, jadwal, atau kegiatan tidak bisa dipindah ke tahun ajaran lain.",
          formData,
        ),
      );
    }
    const checked = await checkClass(v, formData, classId);
    if ("error" in checked) return fail(400, checked.error);

    await db
      .update(classes)
      .set({
        academicYearId: v.academicYearId,
        grade: v.grade,
        majorId: v.majorId,
        section: v.section,
        name: v.name,
        homeroomTeacherId: v.homeroomTeacherId ?? null,
      })
      .where(eq(classes.id, classId));
    await logAudit({
      userId: admin.id,
      action: "CLASS_UPDATE",
      entity: "classes",
      entityId: classId,
      detail: {
        before: {
          name: existing.name,
          grade: existing.grade,
          majorId: existing.majorId,
          section: existing.section,
          homeroom: existing.homeroomTeacher?.name ?? null,
        },
        after: { name: v.name, grade: v.grade, majorId: v.majorId, section: v.section, homeroom: checked.teacher?.name ?? null },
      },
    });

    setFlash(`Kelas ${v.name} disimpan${checked.teacher ? `, wali kelas ${checked.teacher.name}` : ", belum ada wali kelas"}.`);
    redirect(303, `/admin/kelas?tahun=${v.academicYearId}`);
  },

  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const classId = requireId(params.id);
    const cls = await findClass(classId);
    if (!cls) return fail(404, { message: "Kelas tidak ditemukan." } satisfies FormState);
    if (isUsed(cls)) {
      return fail(400, {
        message: `Kelas ${cls.name} tidak bisa dihapus karena sudah punya ${cls.enrollmentCount} riwayat siswa, ${cls.scheduleCount} jadwal, dan ${cls.eventCount} kegiatan kalender.`,
      } satisfies FormState);
    }

    await db.delete(classes).where(eq(classes.id, classId));
    await logAudit({
      userId: admin.id,
      action: "CLASS_DELETE",
      entity: "classes",
      entityId: classId,
      detail: { name: cls.name, academicYear: cls.academicYear.name },
    });
    setFlash(`Kelas ${cls.name} (tahun ajaran ${cls.academicYear.name}) dihapus.`);
    redirect(303, `/admin/kelas?tahun=${cls.academicYearId}`);
  },
};
