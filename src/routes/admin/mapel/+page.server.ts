// I4-04: daftar mata pelajaran (MG-09), dari src/app/admin/mapel/page.tsx.
import { eq } from "drizzle-orm";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { schedules } from "#lib/server/schema.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const subjects = await db.query.subjects.findMany({
    orderBy: { isActive: "desc", group: "asc", name: "asc" },
    // Pengganti `_count: { select: { schedules: true } }` Prisma: subquery count(*) per baris.
    extras: { scheduleCount: (t) => db.$count(schedules, eq(schedules.subjectId, t.id)) },
  });
  return { subjects };
};
