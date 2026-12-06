// FR-02, I4-05: ubah siswa, riwayat kelasnya, dan status akunnya (MG-12), dari src/app/admin/siswa/[id]/page.tsx
// dan src/app/admin/siswa/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { eq, inArray } from "drizzle-orm";
import { dbDate, enrollmentCovers, formatDay, formatDayRange, isoDate, rangeCovers } from "#lib/academic.js";
import { planExit, planMove } from "#lib/enrollment.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { setUserActive } from "#lib/server/account.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { isCheckViolation, isExclusionViolation } from "#lib/server/db-errors.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { hashPassword } from "#lib/server/password.js";
import { getParentOptions } from "#lib/server/queries/master-data.js";
import { classEnrollments, students, users } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { STUDENT_STATUS_LABEL, studentExitSchema, studentMoveSchema, studentUpdateSchema } from "#lib/validation/master-data.js";
import { getClassChoices, nisnOwner, nisTaken, parentExists, readStudentForm } from "../student.server.js";
import type { Actions, PageServerLoad } from "./$types";

const notFound = () => fail(404, { message: "Data siswa tidak ditemukan." } satisfies FormState);

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const [student, parentOptions, classGroups] = await Promise.all([
    db.query.students.findFirst({
      where: { id },
      columns: { nis: true, nisn: true, name: true, gender: true, entryYear: true, status: true, parentId: true },
      with: {
        user: { columns: { username: true, isActive: true } },
        enrollments: {
          orderBy: { joinedAt: "desc" },
          columns: { id: true, joinedAt: true, leftAt: true },
          with: { class: { columns: { name: true }, with: { academicYear: { columns: { name: true } } } } },
        },
      },
    }),
    getParentOptions(),
    getClassChoices(),
  ]);
  const { user, enrollments, ...fields } = found(student);

  const today = schoolNow().date;
  const current = enrollments.find((e) => enrollmentCovers(e, today));
  return {
    student: fields,
    user,
    history: enrollments.map((e) => ({
      id: e.id,
      className: e.class.name,
      yearName: e.class.academicYear.name,
      joinedAt: isoDate(e.joinedAt),
      leftAt: e.leftAt ? isoDate(e.leftAt) : null,
      isCurrent: e.id === current?.id,
    })),
    current: current ? { name: current.class.name, joinedAt: isoDate(current.joinedAt) } : null,
    parentOptions,
    classGroups,
    today,
  };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const studentId = requireId(params.id);
    const existing = await db.query.students.findFirst({ where: { id: studentId } });
    if (!existing) return notFound();

    const formData = await request.formData();
    const parsed = studentUpdateSchema.safeParse(readStudentForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    if (await nisTaken(data.nis, studentId)) return fail(400, fieldError("nis", "NIS sudah terdaftar.", formData));
    const nisnUsed = await nisnOwner(data.nisn, studentId);
    if (nisnUsed) return fail(400, fieldError("nisn", `NISN sudah dipakai ${nisnUsed.name}.`, formData));
    if (!(await parentExists(data.parentId))) {
      return fail(400, fieldError("parentId", "Orang tua tidak ditemukan.", formData));
    }

    const passwordHash = data.password ? await hashPassword(data.password) : undefined;
    // Prisma mengubah siswa dan akunnya dalam satu perintah bersarang; di sini dua update dalam satu transaksi.
    await db.transaction(async (tx) => {
      await tx
        .update(students)
        .set({
          nis: data.nis,
          nisn: data.nisn ?? null,
          name: data.name,
          gender: data.gender ?? null,
          entryYear: data.entryYear ?? null,
          // Prisma: `connect` atau `disconnect`. Di Drizzle cukup isi kolom foreign key-nya.
          parentId: data.parentId ?? null,
        })
        .where(eq(students.id, studentId));
      // Username siswa selalu mengikuti NIS.
      await tx
        .update(users)
        .set({ username: data.nis, ...(passwordHash && { passwordHash }) })
        .where(eq(users.id, existing.userId));
    });

    await logAudit({
      userId: admin.id,
      action: "STUDENT_UPDATE",
      entity: "students",
      entityId: studentId,
      detail: {
        before: {
          nis: existing.nis,
          nisn: existing.nisn,
          name: existing.name,
          gender: existing.gender,
          entryYear: existing.entryYear,
          parentId: existing.parentId,
        },
        after: {
          nis: data.nis,
          nisn: data.nisn ?? null,
          name: data.name,
          gender: data.gender ?? null,
          entryYear: data.entryYear ?? null,
          parentId: data.parentId ?? null,
        },
        passwordReset: !!passwordHash,
      },
    });

    setFlash(`Data ${data.name} disimpan.${passwordHash ? " Password diganti." : ""}`);
    redirect(303, `/admin/siswa/${studentId}`);
  },

  /** Pindah kelas mulai tanggal tertentu, atau koreksi kelas yang salah input (I4-05). */
  move: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const studentId = requireId(params.id);
    const formData = await request.formData();
    const parsed = studentMoveSchema.safeParse({ classId: formData.get("classId"), date: formData.get("date") });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const { classId, date } = parsed.data;

    const [student, cls] = await Promise.all([
      db.query.students.findFirst({
        where: { id: studentId },
        columns: { name: true, status: true },
        with: {
          enrollments: {
            columns: { id: true, classId: true, joinedAt: true, leftAt: true },
            with: { class: { columns: { name: true } } },
          },
        },
      }),
      db.query.classes.findFirst({
        where: { id: classId },
        columns: { name: true },
        with: { academicYear: { columns: { name: true, startDate: true, endDate: true } } },
      }),
    ]);
    if (!student) return notFound();
    if (student.status !== "AKTIF") {
      return fail(400, {
        message: `${student.name} berstatus ${STUDENT_STATUS_LABEL[student.status]}. Kembalikan status Aktif lebih dulu.`,
      } satisfies FormState);
    }
    if (!cls) return fail(400, fieldError("classId", "Kelas tidak ditemukan.", formData));
    if (!rangeCovers(cls.academicYear, date)) {
      const { name, startDate, endDate } = cls.academicYear;
      return fail(
        400,
        fieldError(
          "date",
          `${cls.name} adalah kelas tahun ajaran ${name} (${formatDayRange(startDate, endDate)}). Pilih tanggal di dalam rentang itu.`,
          formData,
        ),
      );
    }

    const plan = planMove(student.enrollments, date, classId);
    if (plan.kind === "same") {
      return fail(400, fieldError("classId", `${student.name} sudah di ${cls.name} pada ${formatDay(date)}.`, formData));
    }
    let message: string;
    try {
      if (plan.kind === "correct") {
        const old = student.enrollments.find((e) => e.id === plan.enrollmentId)!;
        await db.update(classEnrollments).set({ classId }).where(eq(classEnrollments.id, plan.enrollmentId));
        message = `Kelas ${student.name} diperbaiki: ${old.class.name} diganti ${cls.name} sejak ${formatDay(old.joinedAt)}.`;
      } else {
        const { close, create } = plan;
        await db.transaction(async (tx) => {
          if (close) {
            await tx
              .update(classEnrollments)
              .set({ leftAt: dbDate(close.leftAt) })
              .where(eq(classEnrollments.id, close.id));
          }
          await tx.insert(classEnrollments).values({
            studentId,
            classId,
            joinedAt: dbDate(create.joinedAt),
            leftAt: create.leftAt ? dbDate(create.leftAt) : null,
          });
        });
        const old = close ? student.enrollments.find((e) => e.id === close.id) : undefined;
        message = `Mulai ${formatDay(date, { withWeekday: true })}, ${student.name} terdaftar di ${cls.name}.${
          old ? ` Kehadiran sebelum tanggal itu tetap tercatat di ${old.class.name}.` : ""
        }`;
      }
    } catch (error) {
      // Penjaga terakhir dari database: rentang riwayat kelas tidak boleh terbalik atau tumpang tindih
      // (aturan CHECK dan EXCLUDE di tabel class_enrollments).
      if (isExclusionViolation(error) || isCheckViolation(error)) {
        return fail(
          400,
          fieldError(
            "date",
            "Tanggal itu bertabrakan dengan riwayat kelas lain. Periksa tabel riwayat kelas di bawah.",
            formData,
          ),
        );
      }
      throw error;
    }

    await logAudit({
      userId: admin.id,
      action: plan.kind === "correct" ? "STUDENT_CLASS_CORRECT" : "STUDENT_MOVE",
      entity: "students",
      entityId: studentId,
      detail: { to: cls.name, date, plan },
    });
    return { success: true, message } satisfies FormState;
  },

  /** Keluar, pindah sekolah, atau lulus: riwayat kelas ditutup dan akun dinonaktifkan dalam satu langkah. */
  exit: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const studentId = requireId(params.id);
    const formData = await request.formData();
    const parsed = studentExitSchema.safeParse({ status: formData.get("status"), date: formData.get("date") });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const { status, date } = parsed.data;

    const student = await db.query.students.findFirst({
      where: { id: studentId },
      columns: { name: true, status: true, userId: true },
      with: { enrollments: { columns: { id: true, classId: true, joinedAt: true, leftAt: true } } },
    });
    if (!student) return notFound();
    if (student.status !== "AKTIF") {
      return fail(400, {
        message: `${student.name} sudah berstatus ${STUDENT_STATUS_LABEL[student.status]}.`,
      } satisfies FormState);
    }
    const today = schoolNow().date;
    if (date > today) {
      return fail(
        400,
        fieldError(
          "date",
          "Tanggal tidak boleh setelah hari ini. Catat setelah siswa benar-benar berhenti bersekolah.",
          formData,
        ),
      );
    }
    const first = student.enrollments.map((e) => isoDate(e.joinedAt)).sort()[0];
    if (first && date < first) {
      return fail(
        400,
        fieldError("date", `Tanggal tidak boleh sebelum ${formatDay(first)}, hari pertama siswa di kelasnya.`, formData),
      );
    }

    const { close, removeIds } = planExit(student.enrollments, date);
    await db.transaction(async (tx) => {
      if (close)
        await tx
          .update(classEnrollments)
          .set({ leftAt: dbDate(close.leftAt) })
          .where(eq(classEnrollments.id, close.id));
      if (removeIds.length) await tx.delete(classEnrollments).where(inArray(classEnrollments.id, removeIds));
      await tx.update(students).set({ status }).where(eq(students.id, studentId));
      await tx.update(users).set({ isActive: false }).where(eq(users.id, student.userId));
    });

    await logAudit({
      userId: admin.id,
      action: "STUDENT_EXIT",
      entity: "students",
      entityId: studentId,
      detail: { status, lastDay: date, plan: { close, removeIds } },
    });
    // Form keluar diganti bagian "Status: ..." setelah berhasil, jadi pesannya lewat flash agar tetap terbaca.
    setFlash(
      `${student.name} tercatat ${STUDENT_STATUS_LABEL[status]} dengan hari terakhir ${formatDay(date)}. Akun login dinonaktifkan.`,
    );
    redirect(303, `/admin/siswa/${studentId}`);
  },

  /** Mengembalikan siswa ke status Aktif (misalnya salah input). Kelasnya dipilih lagi lewat Pindah kelas. */
  reactivate: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const studentId = requireId(params.id);
    const student = await db.query.students.findFirst({
      where: { id: studentId },
      columns: { name: true, status: true, userId: true },
    });
    if (!student) return notFound();
    if (student.status === "AKTIF")
      return { success: true, message: `${student.name} sudah berstatus Aktif.` } satisfies FormState;

    // Prisma: `$transaction([perintah1, perintah2])`, daftar perintah. Drizzle hanya punya bentuk fungsi.
    await db.transaction(async (tx) => {
      await tx.update(students).set({ status: "AKTIF" }).where(eq(students.id, studentId));
      await tx.update(users).set({ isActive: true }).where(eq(users.id, student.userId));
    });
    await logAudit({
      userId: admin.id,
      action: "STUDENT_REACTIVATE",
      entity: "students",
      entityId: studentId,
      detail: { before: student.status },
    });
    setFlash(
      `${student.name} kembali berstatus Aktif dan bisa login. Daftarkan lagi ke kelasnya lewat form kelas di halaman ini.`,
    );
    redirect(303, `/admin/siswa/${studentId}`);
  },

  setActive: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const student = await db.query.students.findFirst({ where: { id: requireId(params.id) }, columns: { userId: true } });
    if (!student) return notFound();
    return setUserActive(admin, student.userId, await request.formData());
  },
};
