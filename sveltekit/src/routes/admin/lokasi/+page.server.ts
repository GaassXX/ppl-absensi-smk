// S1-07: daftar lokasi sekolah (MG-10), dari src/app/admin/lokasi/page.tsx.
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  return { locations: await db.query.schoolLocations.findMany({ orderBy: { isActive: "desc", name: "asc" } }) };
};
