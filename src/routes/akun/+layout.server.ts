import type { NavFeature } from "#lib/components/layout/nav-config.js";
import { requireUser } from "#lib/server/auth.js";
import { getTeacherContext } from "#lib/server/homeroom.js";
import type { LayoutServerLoad } from "./$types";

// Halaman akun dipakai semua peran, jadi tampilannya mengikuti layout peran pengguna (PU-12).
export const load: LayoutServerLoad = async ({ locals }) => {
  const user = requireUser(locals);
  let features: NavFeature[] = [];
  if (user.role === "TEACHER" && !user.mustChangePassword) {
    const ctx = await getTeacherContext(user.id);
    if (ctx?.homeroomClasses.length) features = ["homeroom"];
  }
  return { user, features };
};
