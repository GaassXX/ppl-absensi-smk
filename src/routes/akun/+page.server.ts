// Profil Saya untuk semua peran: data akun sesuai peran (hanya dibaca), dan ganti password sendiri (PU-12,
// dari src/app/akun/actions.ts). Data diubah oleh Admin TU, jadi di sini tidak ada form ubah data.
import { fail, redirect } from "@sveltejs/kit";
import { and, eq, gt } from "drizzle-orm";
import { config } from "#lib/server/config.js";
import { fieldError, formValues, invalidForm, type FormState } from "#lib/forms.js";
import { loginLockState } from "#lib/login-throttle.js";
import { ROLE_HOME } from "#lib/roles.js";
import { logAudit } from "#lib/server/audit.js";
import { requireUser, type CurrentUser } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getHomeroomTeacher, getTeacherContext } from "#lib/server/homeroom.js";
import { hashPassword, verifyPassword } from "#lib/server/password.js";
import { currentClassNames, getStudentClassOn } from "#lib/server/queries/academic.js";
import { auditLogs, users } from "#lib/server/schema.js";
import { changePasswordSchema } from "#lib/validation/account.js";
import type { Actions, PageServerLoad } from "./$types";

type Detail = { label: string; value: string };

/** Baris data profil sesuai peran. Nilai kosong ditulis apa adanya, supaya pengguna tahu harus melapor ke TU. */
async function profileDetails(user: CurrentUser): Promise<Detail[]> {
  const username: Detail = { label: "Username", value: user.username };
  switch (user.role) {
    case "STUDENT": {
      const student = await db.query.students.findFirst({
        where: { userId: user.id },
        columns: { id: true, nis: true, nisn: true, entryYear: true },
        with: { parent: { columns: { name: true } } },
      });
      if (!student) return [username];
      const cls = await getStudentClassOn(student.id);
      const homeroom = cls ? await getHomeroomTeacher(cls.id) : null;
      return [
        { label: "NIS", value: student.nis },
        { label: "NISN", value: student.nisn ?? "Belum diisi" },
        { label: "Kelas", value: cls?.name ?? "Belum terdaftar di kelas" },
        ...(cls ? [{ label: "Wali kelas", value: homeroom?.name ?? "Belum diatur" }] : []),
        ...(student.entryYear ? [{ label: "Angkatan", value: String(student.entryYear) }] : []),
        { label: "Orang tua", value: student.parent?.name ?? "Belum terhubung" },
      ];
    }
    case "TEACHER": {
      const [teacher, ctx] = await Promise.all([
        db.query.teachers.findFirst({ where: { userId: user.id }, columns: { nip: true } }),
        getTeacherContext(user.id),
      ]);
      const homeroom = ctx?.homeroomClasses.map((c) => c.name).join(", ");
      return [
        username,
        { label: "NIP", value: teacher?.nip ?? "-" },
        ...(homeroom ? [{ label: "Wali kelas", value: homeroom }] : []),
      ];
    }
    case "COUNSELOR": {
      const counselor = await db.query.counselors.findFirst({ where: { userId: user.id }, columns: { nip: true } });
      return [username, { label: "NIP", value: counselor?.nip ?? "-" }];
    }
    case "PARENT": {
      const children = await db.query.students.findMany({
        where: { parent: { userId: user.id } },
        orderBy: { name: "asc" },
        columns: { id: true, name: true },
      });
      const classes = await currentClassNames(children.map((c) => c.id));
      const childText = children.map((c) => (classes.has(c.id) ? `${c.name} (${classes.get(c.id)})` : c.name)).join(", ");
      return [username, { label: "Anak", value: childText || "Belum terhubung" }];
    }
    case "ADMIN":
      return [username];
  }
}

export const load: PageServerLoad = async ({ locals }) => {
  const user = requireUser(locals);
  return { details: await profileDetails(user) };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const user = requireUser(locals);
    const formData = await request.formData();

    const parsed = changePasswordSchema(user.username).safeParse({
      currentPassword: formData.get("currentPassword"),
      newPassword: formData.get("newPassword"),
      confirmPassword: formData.get("confirmPassword"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const { currentPassword, newPassword } = parsed.data;

    // Orang yang memegang sesi orang lain (misalnya HP yang tertinggal) tidak boleh menebak
    // password lama tanpa batas. Aturannya sama dengan kunci login (NFR-02).
    const windowStart = new Date(Date.now() - config.loginLockMinutes * 60_000);
    const failures = await db
      .select({ createdAt: auditLogs.createdAt })
      .from(auditLogs)
      .where(
        and(eq(auditLogs.userId, user.id), eq(auditLogs.action, "PASSWORD_CHANGE_FAILED"), gt(auditLogs.createdAt, windowStart)),
      );
    const lock = loginLockState(
      failures.map((f) => f.createdAt),
      new Date(),
      config.loginMaxAttempts,
      config.loginLockMinutes,
    );
    if (lock.locked) {
      return fail(400, {
        message: `Terlalu banyak percobaan dengan password lama yang salah. Coba lagi dalam ${lock.retryAfterMinutes} menit.`,
        values: formValues(formData),
      } satisfies FormState);
    }

    const account = await db.query.users.findFirst({ where: { id: user.id }, columns: { passwordHash: true } });
    if (!account || !(await verifyPassword(account.passwordHash, currentPassword))) {
      await logAudit({ userId: user.id, action: "PASSWORD_CHANGE_FAILED" });
      return fail(400, fieldError("currentPassword", "Password lama salah.", formData));
    }

    await db
      .update(users)
      .set({ passwordHash: await hashPassword(newPassword), mustChangePassword: false })
      .where(eq(users.id, user.id));
    await logAudit({
      userId: user.id,
      action: "PASSWORD_CHANGED",
      entity: "users",
      entityId: user.id,
      detail: { firstLogin: user.mustChangePassword },
    });

    // Setelah login pertama, langsung lanjut ke halaman peran.
    if (user.mustChangePassword) redirect(303, ROLE_HOME[user.role]);
    return {
      success: true,
      message: "Password berhasil diganti. Gunakan password baru saat login berikutnya.",
    } satisfies FormState;
  },
};
