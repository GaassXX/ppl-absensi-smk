// I4-02: daftar tahun ajaran beserta kedua semesternya (MG-11), dari src/app/admin/tahun-ajaran/page.tsx.
import { count, eq } from "drizzle-orm";
import { pickCurrent, rangeCovers } from "#lib/academic.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { schoolNow } from "#lib/server/school-time.js";
import { classes, schedules } from "#lib/server/schema.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const [years, scheduleCounts] = await Promise.all([
    db.query.academicYears.findMany({
      orderBy: { startDate: "desc" },
      with: { semesters: { orderBy: { number: "asc" } } },
      extras: { classCount: (t) => db.$count(classes, eq(classes.academicYearId, t.id)) },
    }),
    // `groupBy` Prisma menjadi select biasa dengan `.groupBy()`.
    db.select({ semesterId: schedules.semesterId, count: count() }).from(schedules).groupBy(schedules.semesterId),
  ]);
  const schedulesBySemester = new Map(scheduleCounts.map((s) => [s.semesterId, s.count]));
  const today = schoolNow().date;
  const current = pickCurrent(years, today);

  return {
    years: years.map((y) => ({
      id: y.id,
      name: y.name,
      startDate: y.startDate,
      endDate: y.endDate,
      classCount: y.classCount,
      isCurrent: current?.id === y.id,
      semesters: [1, 2].map((n) => {
        const s = y.semesters.find((x) => x.number === n);
        return s
          ? {
              id: s.id,
              startDate: s.startDate,
              endDate: s.endDate,
              running: rangeCovers(s, today),
              schedules: schedulesBySemester.get(s.id) ?? 0,
            }
          : null;
      }),
    })),
  };
};
