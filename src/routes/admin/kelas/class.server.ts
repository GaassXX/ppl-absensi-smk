// I4-03: kelas (rombel) per tahun ajaran dan wali kelasnya (MG-11), dari src/app/admin/kelas/actions.ts dan
// form-data.ts. Bagian yang dipakai beberapa halaman kelas, termasuk Kenaikan kelas.
import { fail, redirect } from "@sveltejs/kit";
import type { z } from "zod";
import { classNameFor, classNameKey, compareClasses } from "#lib/academic.js";
import { fieldError, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import type { CurrentUser } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { getAcademicYearOptions, getMajors } from "#lib/server/queries/academic.js";
import { getTeacherOptions } from "#lib/server/queries/master-data.js";
import { classes } from "#lib/server/schema.js";
import type { classSchema } from "#lib/validation/academic.js";

export function readClassForm(formData: FormData) {
  return {
    academicYearId: formData.get("academicYearId"),
    grade: formData.get("grade"),
    majorId: formData.get("majorId"),
    section: formData.get("section"),
    name: formData.get("name"),
    homeroomTeacherId: formData.get("homeroomTeacherId"),
  };
}

type ClassInput = z.infer<typeof classSchema>;

/** Memeriksa tahun ajaran, jurusan, guru, dan nama kelas yang sama di tahun ajaran itu. */
export async function checkClass(v: ClassInput, formData: FormData, exceptId?: number) {
  const [year, major, teacher, sameYear] = await Promise.all([
    db.query.academicYears.findFirst({ where: { id: v.academicYearId }, columns: { id: true, name: true } }),
    db.query.majors.findFirst({ where: { id: v.majorId }, columns: { code: true } }),
    v.homeroomTeacherId
      ? db.query.teachers.findFirst({ where: { id: v.homeroomTeacherId, user: { isActive: true } }, columns: { name: true } })
      : undefined,
    db.query.classes.findMany({
      where: { academicYearId: v.academicYearId },
      columns: { id: true, name: true, grade: true, majorId: true, section: true },
    }),
  ]);
  if (!year) return { error: fieldError("academicYearId", "Tahun ajaran tidak ditemukan.", formData) };
  if (!major) return { error: fieldError("majorId", "Jurusan tidak ditemukan.", formData) };
  if (v.homeroomTeacherId && !teacher) {
    return { error: fieldError("homeroomTeacherId", "Guru tidak ditemukan atau sudah nonaktif.", formData) };
  }

  const others = sameYear.filter((c) => c.id !== exceptId);
  const duplicate = others.find((c) => classNameKey(c.name) === classNameKey(v.name));
  if (duplicate) {
    // Usulkan nomor rombel yang belum dipakai untuk tingkat dan jurusan yang sama.
    const used = others.filter((c) => c.grade === v.grade && c.majorId === v.majorId).map((c) => c.section);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return {
      error: fieldError(
        "name",
        `Kelas ${duplicate.name} sudah ada di tahun ajaran ${year.name}. Nomor rombel berikutnya yang belum dipakai: ${next} (${classNameFor(v.grade, major.code, next)}).`,
        formData,
      ),
    };
  }
  return { year, teacher: teacher ?? null };
}

/** Data pilihan untuk form kelas. Pemanggil wajib sudah memanggil requireRole("ADMIN"). */
export async function getClassFormData(exceptClassId?: number) {
  const [years, majors, teachers, homerooms] = await Promise.all([
    getAcademicYearOptions(),
    getMajors(),
    getTeacherOptions(),
    db.query.classes.findMany({
      where: { homeroomTeacherId: { isNotNull: true }, ...(exceptClassId ? { id: { ne: exceptClassId } } : {}) },
      columns: { name: true, academicYearId: true, homeroomTeacherId: true },
    }),
  ]);
  const homeroomsByYear: Record<number, Record<number, string[]>> = {};
  for (const c of homerooms) {
    const byTeacher = (homeroomsByYear[c.academicYearId] ??= {});
    (byTeacher[c.homeroomTeacherId!] ??= []).push(c.name);
  }
  return { years, majors, teachers, homeroomsByYear };
}

/**
 * Menyalin daftar kelas (nama, tingkat, jurusan, rombel) dari tahun ajaran lain, tanpa siswa dan wali
 * kelas. Dipakai di awal tahun ajaran sebelum kenaikan kelas (I4-06). `returnTo` = "kenaikan" jika
 * dipanggil dari halaman Kenaikan kelas. Jika berhasil, fungsi ini mengalihkan halaman.
 */
export async function copyClassesFromYear(admin: CurrentUser, targetYearId: number, sourceYearId: number, returnTo?: "kenaikan") {
  const [target, source] = await Promise.all([
    db.query.academicYears.findFirst({
      where: { id: targetYearId },
      columns: { name: true },
      with: { classes: { columns: { name: true } } },
    }),
    db.query.academicYears.findFirst({
      where: { id: sourceYearId },
      columns: { name: true },
      with: { classes: { columns: { name: true, grade: true, majorId: true, section: true } } },
    }),
  ]);
  if (!target || !source) return fail(404, { message: "Tahun ajaran tidak ditemukan." } satisfies FormState);

  const taken = new Set(target.classes.map((c) => classNameKey(c.name)));
  const toCreate = source.classes.filter((c) => !taken.has(classNameKey(c.name))).sort(compareClasses);
  if (toCreate.length === 0)
    return fail(400, { message: `Semua kelas ${source.name} sudah ada di ${target.name}.` } satisfies FormState);

  // `createMany` Prisma menjadi satu `insert` dengan banyak baris.
  await db.insert(classes).values(
    toCreate.map((c) => ({
      academicYearId: targetYearId,
      grade: c.grade,
      majorId: c.majorId,
      section: c.section,
      name: c.name,
    })),
  );
  await logAudit({
    userId: admin.id,
    action: "CLASS_COPY",
    entity: "classes",
    detail: { from: source.name, to: target.name, created: toCreate.map((c) => c.name) },
  });

  if (returnTo === "kenaikan") {
    setFlash(`${toCreate.length} kelas disalin dari ${source.name} ke ${target.name}. Sekarang naikkan siswa per kelas.`);
    redirect(303, `/admin/kelas/kenaikan?dari=${sourceYearId}&ke=${targetYearId}`);
  }
  setFlash(
    `${toCreate.length} kelas disalin dari ${source.name} ke ${target.name}. Langkah berikutnya: atur wali kelasnya, lalu naikkan siswa lewat Kenaikan kelas.`,
  );
  redirect(303, `/admin/kelas?tahun=${targetYearId}`);
}
