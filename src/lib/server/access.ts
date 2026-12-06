// Aturan pengalihan halaman (MG-07), disalin dari src/proxy.ts dan requireRole di src/lib/dal.ts.
// Sengaja tanpa database dan tanpa SvelteKit, supaya bisa diuji dengan unit test.
import type { Role } from "#lib/enums.js";
import { ACCOUNT_PATH, ROLE_HOME, roleForPath } from "#lib/roles.js";

/** Bagian data pengguna yang menentukan halaman mana yang boleh dibuka. */
export type AccessUser = { role: Role; mustChangePassword: boolean };

/**
 * Alamat tujuan jika pengguna tidak boleh membuka halaman untuk `roles`, atau `null` jika boleh.
 * Urutannya: belum login ke /login, wajib ganti password ke /akun (PU-14), peran lain ke berandanya.
 */
export function roleRedirect(user: AccessUser | null, roles: readonly Role[]): string | null {
  if (!user) return "/login";
  if (user.mustChangePassword) return ACCOUNT_PATH;
  if (!roles.includes(user.role)) return ROLE_HOME[user.role];
  return null;
}

/**
 * Pemeriksaan di pintu depan (hooks.server.ts), pengganti proxy.ts. Pemeriksaan yang berlaku tetap
 * `requireRole` di setiap `load` dan action (aturan 5 di docs/6-migrasi-sveltekit.md).
 */
export function pathRedirect(pathname: string, user: AccessUser | null): string | null {
  if (pathname === "/") {
    if (!user) return "/login";
    return user.mustChangePassword ? ACCOUNT_PATH : ROLE_HOME[user.role];
  }
  // Halaman akun boleh dibuka semua peran, asal sudah login.
  if (pathname === ACCOUNT_PATH || pathname.startsWith(`${ACCOUNT_PATH}/`)) {
    return user ? null : "/login";
  }
  const role = roleForPath(pathname);
  return role ? roleRedirect(user, [role]) : null;
}
