// Login (MG-07), dari `login` di src/app/actions/auth.ts.
import { fail, redirect } from "@sveltejs/kit";
import argon2 from "argon2";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { config } from "#lib/server/config.js";
import { loginLockState } from "#lib/login-throttle.js";
import { ACCOUNT_PATH, ROLE_HOME } from "#lib/roles.js";
import { logAudit } from "#lib/server/audit.js";
import { createSession } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { auditLogs } from "#lib/server/schema.js";
import type { Actions } from "./$types";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi.").max(50, "Username maksimal 50 karakter."),
  password: z.string().min(1, "Password wajib diisi.").max(200, "Password terlalu panjang."),
});

export type LoginState = {
  message?: string;
  fieldErrors?: { username?: string[]; password?: string[] };
  username?: string;
};

const INVALID_LOGIN = "Username atau password salah.";

// Hash pengganti untuk username yang tidak ada, agar waktu respons tetap mirip
// dan penyerang tidak bisa menebak username mana yang terdaftar.
let dummyHash: Promise<string> | undefined;

/** Waktu login gagal untuk username ini dalam jendela pembatasan, setelah login berhasil terakhir. */
async function recentFailures(username: string, userId: number | undefined) {
  const windowStart = new Date(Date.now() - config.loginLockMinutes * 60_000);
  const lastLogin = userId
    ? await db.query.auditLogs.findFirst({
        where: { userId, action: "LOGIN" },
        orderBy: { createdAt: "desc" },
        columns: { createdAt: true },
      })
    : undefined;
  const since = lastLogin && lastLogin.createdAt > windowStart ? lastLogin.createdAt : windowStart;

  const rows = await db
    .select({ createdAt: auditLogs.createdAt })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, "LOGIN_FAILED"),
        // Tanggal dibandingkan lewat kolomnya, supaya Drizzle mengirimnya sebagai waktu UTC (bagian 11).
        gt(auditLogs.createdAt, since),
        sql`${auditLogs.detail} ->> 'username' = ${username}`,
      ),
    )
    .orderBy(desc(auditLogs.createdAt));
  return rows.map((r) => r.createdAt);
}

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    const formData = await request.formData();
    const parsed = loginSchema.safeParse({
      username: formData.get("username"),
      password: formData.get("password"),
    });
    if (!parsed.success) {
      return fail(400, {
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
        username: String(formData.get("username") ?? ""),
      } satisfies LoginState);
    }

    const { username, password } = parsed.data;
    const user = await db.query.users.findFirst({
      where: { username },
      columns: { id: true, role: true, isActive: true, passwordHash: true, mustChangePassword: true },
    });

    // Cek kunci sebelum memeriksa password, agar penebakan berhenti total selama dikunci.
    const lock = loginLockState(
      await recentFailures(username, user?.id),
      new Date(),
      config.loginMaxAttempts,
      config.loginLockMinutes,
    );
    if (lock.locked) {
      await logAudit({ userId: user?.id, action: "LOGIN_BLOCKED", detail: { username } });
      return fail(400, {
        message: `Terlalu banyak percobaan login yang gagal. Coba lagi dalam ${lock.retryAfterMinutes} menit.`,
        username,
      } satisfies LoginState);
    }

    dummyHash ??= argon2.hash("dummy-password-for-timing");
    const passwordOk = await argon2.verify(user?.passwordHash ?? (await dummyHash), password);

    if (!user || !passwordOk) {
      await logAudit({ userId: user?.id, action: "LOGIN_FAILED", detail: { username } });
      return fail(400, { message: INVALID_LOGIN, username } satisfies LoginState);
    }
    if (!user.isActive) {
      await logAudit({ userId: user.id, action: "LOGIN_FAILED", detail: { username, reason: "inactive" } });
      return fail(400, { message: "Akun Anda dinonaktifkan. Hubungi Admin TU.", username } satisfies LoginState);
    }

    await createSession(cookies, { userId: user.id, role: user.role });
    await logAudit({ userId: user.id, action: "LOGIN" });
    // Siswa hasil impor (password awal = NIS) wajib mengganti password lebih dulu (PU-14).
    redirect(303, user.mustChangePassword ? ACCOUNT_PATH : ROLE_HOME[user.role]);
  },
};
