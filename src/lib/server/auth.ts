// Sesi login dan hak akses (MG-07), pengganti src/lib/dal.ts dan src/lib/session.ts.
// Pengguna dibaca sekali per request di hooks.server.ts lalu disimpan di `locals.user`.
// Panggil `requireRole(locals, ...)` di setiap `load` dan action yang dilindungi (NFR-02).
import { redirect, type Cookies } from "@sveltejs/kit";
import { dev } from "$app/env";
import type { Role } from "#lib/enums.js";
import { userDisplayName } from "#lib/user-name.js";
import { roleRedirect } from "./access.js";
import { db } from "./db.js";
import { SESSION_COOKIE, SESSION_DURATION_MS, signSession, verifySession, type SessionPayload } from "./jwt.js";
import { USER_NAME_WITH } from "./user-name.js";

export type CurrentUser = {
  id: number;
  username: string;
  role: Role;
  name: string;
  /** Harus mengganti password dulu sebelum membuka halaman lain (PU-14). */
  mustChangePassword: boolean;
};

/** Pengguna pemilik token sesi, atau `null`. Akun nonaktif dianggap tidak login. */
export async function loadCurrentUser(token: string | undefined): Promise<CurrentUser | null> {
  const session = await verifySession(token);
  if (!session) return null;

  const user = await db.query.users.findFirst({
    where: { id: session.userId },
    columns: { id: true, username: true, role: true, isActive: true, mustChangePassword: true },
    with: USER_NAME_WITH,
  });
  if (!user || !user.isActive) return null;

  // Peran diambil dari database, bukan dari token, agar perubahan peran langsung berlaku.
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    name: userDisplayName(user),
    mustChangePassword: user.mustChangePassword,
  };
}

/**
 * Memastikan pengguna login dengan salah satu peran yang diizinkan.
 * Pengguna yang masih memakai password awal diarahkan ke halaman ganti password (PU-14),
 * sehingga semua halaman dan action tertutup sampai password diganti.
 */
export function requireRole(locals: App.Locals, ...roles: Role[]): CurrentUser {
  const target = roleRedirect(locals.user, roles);
  if (target) redirect(303, target);
  return locals.user!;
}

/** Pengguna yang sedang login dengan peran apa pun. Untuk halaman yang dipakai semua peran, misalnya /akun. */
export function requireUser(locals: App.Locals): CurrentUser {
  if (!locals.user) redirect(303, "/login");
  return locals.user;
}

export async function createSession(cookies: Cookies, payload: SessionPayload) {
  const expires = new Date(Date.now() + SESSION_DURATION_MS);
  cookies.set(SESSION_COOKIE, await signSession(payload, expires), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    // Sama dengan aplikasi Next.js: aman (HTTPS) di production, biasa saat development.
    secure: !dev,
    expires,
  });
}

export function deleteSession(cookies: Cookies) {
  cookies.delete(SESSION_COOKIE, { path: "/" });
}
