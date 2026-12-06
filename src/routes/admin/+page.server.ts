// Dashboard Admin TU (FR-15, MG-15), dari src/app/admin/page.tsx: kehadiran hari ini, data master, dan daftar
// persiapan tahun ajaran (I4-10). Halaman memuat ulang datanya setiap 10 detik (AutoRefresh).
import { and, eq, inArray } from "drizzle-orm";
import { getTodayOverview } from "#lib/server/attendance/dashboard.js";
import { requireRole } from "#lib/server/auth.js";
import { config } from "#lib/server/config.js";
import { db } from "#lib/server/db.js";
import { getCurrentSemester } from "#lib/server/queries/academic.js";
import { getSetupChecklist } from "#lib/server/queries/setup-checklist.js";
import { leaveRequests, schedules, schoolLocations, students, teachers, users } from "#lib/server/schema.js";
import { formatDate, formatTime } from "#lib/time.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const semester = await getCurrentSemester();
  const [overview, studentCount, teacherCount, scheduleCount, locationCount, pendingLeaves, checklist] = await Promise.all([
    getTodayOverview(),
    db.$count(students, eq(students.status, "AKTIF")),
    // Guru yang akunnya aktif. Filter relasi Prisma (`user: { isActive: true }`) menjadi subquery.
    db.$count(teachers, inArray(teachers.userId, db.select({ id: users.id }).from(users).where(eq(users.isActive, true)))),
    semester ? db.$count(schedules, and(eq(schedules.semesterId, semester.id), eq(schedules.isActive, true))) : 0,
    db.$count(schoolLocations, eq(schoolLocations.isActive, true)),
    db.$count(leaveRequests, eq(leaveRequests.status, "PENDING")),
    getSetupChecklist(),
  ]);
  const tz = config.timezone;

  return {
    dateText: formatDate(new Date(), tz),
    totals: overview.totals,
    // Jam dibuka diformat di server: zona waktu sekolah hanya ada di server (#lib/server/config.ts).
    sessions: overview.sessions.map((s) => ({ ...s, openedText: formatTime(s.openedAt, tz) })),
    counts: { students: studentCount, teachers: teacherCount, schedules: scheduleCount, locations: locationCount, pendingLeaves },
    checklist,
  };
};
