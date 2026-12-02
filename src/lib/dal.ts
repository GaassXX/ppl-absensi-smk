// Data Access Layer: satu-satunya tempat untuk mengetahui siapa pengguna saat ini.
// Panggil `requireRole` di setiap page, Server Action, dan Route Handler yang dilindungi.
// Proxy hanya pemeriksaan awal; pemeriksaan yang berlaku ada di sini (NFR-02).
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ACCOUNT_PATH, ROLE_HOME } from "@/lib/roles";
import { USER_NAME_SELECT, userDisplayName } from "@/lib/user-name";

export type CurrentUser = {
  id: number;
  username: string;
  role: Role;
  name: string;
  /** Harus mengganti password dulu sebelum membuka halaman lain (PU-14). */
  mustChangePassword: boolean;
};

/** Pengguna yang sedang login, atau `null`. Akun nonaktif dianggap tidak login. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      ...USER_NAME_SELECT, // termasuk username
    },
  });
  if (!user || !user.isActive) return null;

  const name = userDisplayName(user);

  // Peran diambil dari database, bukan dari token, agar perubahan peran langsung berlaku.
  return { id: user.id, username: user.username, role: user.role, name, mustChangePassword: user.mustChangePassword };
});

/**
 * Memastikan pengguna login dengan salah satu peran yang diizinkan.
 * Pengguna yang masih memakai password awal diarahkan ke halaman ganti password (PU-14),
 * sehingga semua halaman dan Server Action tertutup sampai password diganti.
 */
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect(ACCOUNT_PATH);
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}

/** Pengguna yang sedang login dengan peran apa pun. Untuk halaman yang dipakai semua peran, misalnya /akun. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
