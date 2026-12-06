// FR-02, I4-05: tambah siswa (MG-12), dari src/app/admin/siswa/baru/page.tsx dan `createStudent` di
// src/app/admin/siswa/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { dbDate, formatDay } from "#lib/academic.js";
import { joinDateFor } from "#lib/enrollment.js";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { hashPassword } from "#lib/server/password.js";
import { getParentOptions } from "#lib/server/queries/master-data.js";
import { classEnrollments, students, users } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { studentCreateSchema } from "#lib/validation/master-data.js";
import { getClassChoices, listHref, nisnOwner, nisTaken, parentExists, readStudentForm } from "../student.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const [classGroups, parentOptions] = await Promise.all([getClassChoices(), getParentOptions()]);
  // Kelas awal: kelas dari filter daftar siswa yang sedang dibuka (prinsip UI/UX 4).
  const kelas = url.searchParams.get("kelas");
  const defaultClass = kelas ? classGroups.flatMap((g) => g.options).find((c) => c.name === kelas) : undefined;
  const today = schoolNow().date;
  const thisSchoolYear = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) >= 7 ? 0 : 1);
  return {
    classGroups,
    parentOptions,
    defaultClass: defaultClass ? { id: defaultClass.id, name: defaultClass.name } : null,
    defaultEntryYear: thisSchoolYear,
  };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = studentCreateSchema.safeParse(readStudentForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    if (await nisTaken(data.nis)) return fail(400, fieldError("nis", "NIS sudah terdaftar.", formData));
    const nisnUsed = await nisnOwner(data.nisn);
    if (nisnUsed) return fail(400, fieldError("nisn", `NISN sudah dipakai ${nisnUsed.name}.`, formData));
    if (!(await parentExists(data.parentId))) {
      return fail(400, fieldError("parentId", "Orang tua tidak ditemukan.", formData));
    }

    const cls = await db.query.classes.findFirst({
      where: { id: data.classId },
      columns: { id: true, name: true, academicYearId: true },
      with: { academicYear: { columns: { name: true, startDate: true, endDate: true } } },
    });
    if (!cls) return fail(400, fieldError("classId", "Kelas tidak ditemukan.", formData));
    const joinedAt = joinDateFor(cls.academicYear, schoolNow().date);
    if (!joinedAt) {
      return fail(
        400,
        fieldError(
          "classId",
          `Tahun ajaran ${cls.academicYear.name} sudah selesai. Pilih kelas tahun ajaran berjalan.`,
          formData,
        ),
      );
    }

    // Tanpa password dari admin, password awal = NIS dan wajib diganti saat login pertama (sama dengan impor).
    const passwordHash = await hashPassword(data.password ?? data.nis);
    // Prisma membuat akun, data siswa, dan riwayat kelas dalam satu perintah bersarang (otomatis satu transaksi).
    // Di Drizzle menjadi tiga insert dalam satu transaksi.
    const student = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ username: data.nis, role: "STUDENT", passwordHash, mustChangePassword: !data.password })
        .returning({ id: users.id });
      const [student] = await tx
        .insert(students)
        .values({
          userId: user.id,
          nis: data.nis,
          nisn: data.nisn ?? null,
          name: data.name,
          gender: data.gender ?? null,
          entryYear: data.entryYear ?? null,
          parentId: data.parentId ?? null,
        })
        .returning({ id: students.id });
      await tx.insert(classEnrollments).values({ studentId: student.id, classId: cls.id, joinedAt: dbDate(joinedAt) });
      return student;
    });

    await logAudit({
      userId: admin.id,
      action: "STUDENT_CREATE",
      entity: "students",
      entityId: student.id,
      detail: {
        nis: data.nis,
        nisn: data.nisn ?? null,
        name: data.name,
        className: cls.name,
        joinedAt,
        mustChangePassword: !data.password,
      },
    });

    setFlash(
      `${data.name} (NIS ${data.nis}) ditambahkan ke ${cls.name} mulai ${formatDay(joinedAt)}.` +
        (data.password ? "" : " Password awal = NIS, wajib diganti saat login pertama."),
    );
    redirect(303, await listHref(cls));
  },
};
