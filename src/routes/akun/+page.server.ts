// Ganti password sendiri untuk semua peran (PU-12), dari src/app/akun/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { and, eq, gt } from "drizzle-orm";
import { config } from "#lib/server/config.js";
import { fieldError, formValues, invalidForm, type FormState } from "#lib/forms.js";
import { loginLockState } from "#lib/login-throttle.js";
import { ROLE_HOME } from "#lib/roles.js";
import { logAudit } from "#lib/server/audit.js";
import { requireUser } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { hashPassword, verifyPassword } from "#lib/server/password.js";
import { auditLogs, users } from "#lib/server/schema.js";
import { changePasswordSchema } from "#lib/validation/account.js";
import type { Actions } from "./$types";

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
