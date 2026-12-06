// S1-05: daftar guru (MG-10), dari src/app/admin/guru/page.tsx.
import { eq } from "drizzle-orm";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { schedules } from "#lib/server/schema.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const query = url.searchParams.get("q")?.trim() ?? "";
  const like = `%${query}%`;

  const teachers = await db.query.teachers.findMany({
    // `mode: "insensitive"` di Prisma menjadi `ilike`. Seperti Prisma, % dan _ di kata kunci tidak di-escape.
    where: query ? { OR: [{ name: { ilike: like } }, { nip: { like } }, { user: { username: { ilike: like } } }] } : {},
    orderBy: { name: "asc" },
    columns: { id: true, nip: true, name: true },
    with: { user: { columns: { username: true, isActive: true } } },
    extras: { scheduleCount: (t) => db.$count(schedules, eq(schedules.teacherId, t.id)) },
  });
  return { teachers, query };
};
