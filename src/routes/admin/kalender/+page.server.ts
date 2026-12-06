// MD-07: kalender sekolah (MG-11), dari src/app/admin/kalender/page.tsx.
import { eq } from "drizzle-orm";
import { dbDate } from "#lib/academic.js";
import { addDays } from "#lib/attendance/report-rules.js";
import { EVENT_SOURCE_WITH } from "#lib/attendance/source.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { schoolNow } from "#lib/server/school-time.js";
import { attendanceSessions } from "#lib/server/schema.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const showPast = url.searchParams.get("lalu") === "1";
  const today = schoolNow().date;
  const events = await db.query.schoolEvents.findMany({
    where: showPast ? {} : { dateTo: { gte: dbDate(addDays(today, -30)) } },
    orderBy: { dateFrom: showPast ? "desc" : "asc", id: "asc" },
    limit: 200,
    with: { ...EVENT_SOURCE_WITH, teacher: { columns: { name: true } } },
    extras: { sessionCount: (t) => db.$count(attendanceSessions, eq(attendanceSessions.eventId, t.id)) },
  });
  return { showPast, events };
};
