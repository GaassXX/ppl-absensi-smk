// I4-03: kelas per tahun ajaran, dikelompokkan per tingkat, beserta wali kelasnya (MG-11), dari
// src/app/admin/kelas/page.tsx, serta action `setHomeroom` dan `copyClassesFromYear`.
import { fail } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { GRADES, compareClasses, pickCurrent, yearRefDate } from "#lib/academic.js";
import type { FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { enrollmentCoversSql, getAcademicYears, getMajors } from "#lib/server/queries/academic.js";
import { getTeacherOptions } from "#lib/server/queries/master-data.js";
import { schoolNow } from "#lib/server/school-time.js";
import { classEnrollments, classes, schedules } from "#lib/server/schema.js";
import { copyClassesFromYear } from "./class.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const [years, majors] = await Promise.all([getAcademicYears(), getMajors()]);
  const today = schoolNow().date;
  const current = pickCurrent(years, today);
  const year = years.find((y) => String(y.id) === url.searchParams.get("tahun")) ?? current ?? years[0];
  if (!year) return { year: null };

  // Jumlah siswa dihitung pada hari ini, atau pada awal/akhir tahun ajaran jika tahun itu belum/sudah lewat.
  const countDate = yearRefDate(year, today);
  const [list, teachers] = await Promise.all([
    db.query.classes.findMany({
      where: { academicYearId: year.id },
      columns: { id: true, name: true, grade: true },
      with: {
        major: { columns: { code: true, name: true } },
        homeroomTeacher: { columns: { id: true, name: true }, with: { user: { columns: { isActive: true } } } },
      },
      extras: {
        scheduleCount: (t) => db.$count(schedules, eq(schedules.classId, t.id)),
        // Pengganti `classEnrollment.groupBy` di versi lama: hitungan per kelas langsung di query kelas.
        studentCount: (t) => db.$count(classEnrollments, and(eq(classEnrollments.classId, t.id), enrollmentCoversSql(countDate))),
      },
    }),
    getTeacherOptions(),
  ]);
  list.sort(compareClasses);

  // Sumber salinan saat tahun ajaran ini belum punya kelas: tahun ajaran sebelumnya yang punya kelas.
  const copySource =
    list.length === 0
      ? ((await db.query.academicYears.findFirst({
          // `classes: { some: {} }` di Prisma: cukup `classes: true` (ada minimal satu kelas).
          where: { id: { ne: year.id }, startDate: { lt: year.startDate }, classes: true },
          orderBy: { startDate: "desc" },
          columns: { id: true, name: true },
          extras: { count: (t) => db.$count(classes, eq(classes.academicYearId, t.id)) },
        })) ?? null)
      : null;

  return {
    year: { id: year.id, name: year.name },
    years: years.map((y) => ({ id: y.id, label: y.id === current?.id ? `${y.name} (berjalan)` : y.name })),
    isCurrent: year.id === current?.id,
    countDate,
    today,
    majorCount: majors.length,
    totalStudents: list.reduce((sum, c) => sum + c.studentCount, 0),
    withoutHomeroom: list.filter((c) => !c.homeroomTeacher).length,
    classCount: list.length,
    grades: GRADES.filter((g) => list.some((c) => c.grade === g)).map((grade) => {
      const rows = list.filter((c) => c.grade === grade);
      return { grade, rows, students: rows.reduce((sum, c) => sum + c.studentCount, 0) };
    }),
    teachers,
    copySource,
  };
};

const teacherIdSchema = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().positive().nullable());

/** Hasil action wali kelas menyebut kelasnya, supaya pesannya muncul di baris yang benar. */
type HomeroomState = FormState & { classId?: number };

export const actions: Actions = {
  /** Mengatur wali kelas langsung dari daftar kelas, tanpa membuka form kelas. */
  setHomeroom: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const classId = parseId(String(formData.get("classId") ?? ""));
    const cls = classId
      ? await db.query.classes.findFirst({
          where: { id: classId },
          columns: { id: true, name: true, academicYearId: true },
          with: { homeroomTeacher: { columns: { id: true, name: true } } },
        })
      : undefined;
    if (!classId || !cls)
      return fail(404, { message: "Kelas tidak ditemukan.", classId: classId ?? undefined } satisfies HomeroomState);
    const parsed = teacherIdSchema.safeParse(formData.get("teacherId"));
    if (!parsed.success) return fail(400, { message: "Pilihan guru tidak valid.", classId } satisfies HomeroomState);
    const teacherId = parsed.data;
    if ((cls.homeroomTeacher?.id ?? null) === teacherId)
      return { success: true, message: "Tidak ada perubahan.", classId } satisfies HomeroomState;

    let teacher: { name: string } | null = null;
    if (teacherId !== null) {
      teacher =
        (await db.query.teachers.findFirst({ where: { id: teacherId, user: { isActive: true } }, columns: { name: true } })) ??
        null;
      if (!teacher) return fail(400, { message: "Guru tidak ditemukan atau sudah nonaktif.", classId } satisfies HomeroomState);
    }

    await db.update(classes).set({ homeroomTeacherId: teacherId }).where(eq(classes.id, classId));
    await logAudit({
      userId: admin.id,
      action: teacherId === null ? "HOMEROOM_UNSET" : "HOMEROOM_SET",
      entity: "classes",
      entityId: classId,
      detail: { className: cls.name, before: cls.homeroomTeacher?.name ?? null, after: teacher?.name ?? null },
    });

    if (!teacher) return { success: true, message: `Wali kelas ${cls.name} dikosongkan.`, classId } satisfies HomeroomState;
    // Satu guru boleh mewalikan lebih dari satu kelas, tetapi beri tahu agar tidak terjadi tanpa sengaja.
    const others = await db.query.classes.findMany({
      where: { academicYearId: cls.academicYearId, homeroomTeacherId: teacherId!, id: { ne: classId } },
      columns: { name: true },
    });
    const note = others.length ? ` ${teacher.name} juga wali kelas ${others.map((c) => c.name).join(", ")}.` : "";
    return {
      success: true,
      message: `Wali kelas ${cls.name} disimpan: ${teacher.name}.${note}`,
      classId,
    } satisfies HomeroomState;
  },

  /** Salin daftar kelas dari tahun ajaran sebelumnya (tombol di daftar kelas yang masih kosong). */
  copy: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const targetYearId = parseId(String(formData.get("targetYearId") ?? ""));
    const sourceYearId = parseId(String(formData.get("sourceYearId") ?? ""));
    if (!targetYearId || !sourceYearId) return fail(404, { message: "Tahun ajaran tidak ditemukan." } satisfies FormState);
    return copyClassesFromYear(admin, targetYearId, sourceYearId);
  },
};
