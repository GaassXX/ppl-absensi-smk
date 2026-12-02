"use server";

// Ganti password sendiri untuk semua peran (PU-12).
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { config } from "@/lib/config";
import { fieldError, formValues, invalidForm, type FormState } from "@/lib/forms";
import { loginLockState } from "@/lib/login-throttle";
import { hashPassword, verifyPassword } from "@/lib/password";
import { ROLE_HOME } from "@/lib/roles";
import { changePasswordSchema } from "@/lib/validation/account";

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();

  const parsed = changePasswordSchema(user.username).safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const { currentPassword, newPassword } = parsed.data;

  // Orang yang memegang sesi orang lain (misalnya HP yang tertinggal) tidak boleh menebak
  // password lama tanpa batas. Aturannya sama dengan kunci login (NFR-02).
  const windowStart = new Date(Date.now() - config.loginLockMinutes * 60_000);
  const failures = await prisma.auditLog.findMany({
    where: { userId: user.id, action: "PASSWORD_CHANGE_FAILED", createdAt: { gt: windowStart } },
    select: { createdAt: true },
  });
  const lock = loginLockState(
    failures.map((f) => f.createdAt),
    new Date(),
    config.loginMaxAttempts,
    config.loginLockMinutes,
  );
  if (lock.locked) {
    return {
      message: `Terlalu banyak percobaan dengan password lama yang salah. Coba lagi dalam ${lock.retryAfterMinutes} menit.`,
      values: formValues(formData),
    };
  }

  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!account || !(await verifyPassword(account.passwordHash, currentPassword))) {
    await logAudit({ userId: user.id, action: "PASSWORD_CHANGE_FAILED" });
    return fieldError("currentPassword", "Password lama salah.", formData);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
  });
  await logAudit({
    userId: user.id,
    action: "PASSWORD_CHANGED",
    entity: "users",
    entityId: user.id,
    detail: { firstLogin: user.mustChangePassword },
  });

  // Setelah login pertama, langsung lanjut ke halaman peran.
  if (user.mustChangePassword) redirect(ROLE_HOME[user.role]);
  return { success: true, message: "Password berhasil diganti. Gunakan password baru saat login berikutnya." };
}
