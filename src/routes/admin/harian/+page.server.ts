// D-28: Admin TU memantau absen harian semua kelas hari ini, dan membukanya sebagai cadangan jika wali kelas
// berhalangan. Sesinya tetap tercatat milik wali kelas (#lib/server/attendance/daily.ts).
import { fail, redirect } from "@sveltejs/kit";
import type { FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { config } from "#lib/server/config.js";
import { getDailyStatus, openDailySession } from "#lib/server/attendance/daily.js";
import { getTodayOverview } from "#lib/server/attendance/dashboard.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getClasses } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { formatDate } from "#lib/time.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const classes = await getClasses();
  const teacherIds = [...new Set(classes.flatMap((c) => (c.homeroomTeacherId ? [c.homeroomTeacherId] : [])))];
  const [status, overview, teachers] = await Promise.all([
    getDailyStatus(classes.map((c) => ({ id: c.id, name: c.name }))),
    getTodayOverview(),
    teacherIds.length
      ? db.query.teachers.findMany({ where: { id: { in: teacherIds } }, columns: { id: true, name: true } })
      : Promise.resolve([]),
  ]);
  const stats = new Map(overview.sessions.map((s) => [s.id, s]));
  return {
    date: formatDate(schoolNow().now, config.timezone),
    hours: status.hours,
    classes: status.classes.map((c) => {
      const homeroomId = classes.find((k) => k.id === c.id)?.homeroomTeacherId;
      const st = c.session ? stats.get(c.session.id) : undefined;
      return {
        ...c,
        homeroomName: teachers.find((t) => t.id === homeroomId)?.name ?? null,
        stats: st
          ? {
              present: st.hadir + st.terlambat,
              terlambat: st.terlambat,
              total: st.totalStudents,
              pulang: st.sudahSelesai,
              izin: st.izin,
              dispensasi: st.dispensasi,
              pkl: st.pkl,
              menungguIzin: st.menungguIzin,
            }
          : null,
      };
    }),
  };
};

export const actions: Actions = {
  /** Cadangan: Admin TU membuka absen harian kelas yang wali kelasnya berhalangan. */
  open: async ({ locals, request }) => {
    const user = requireRole(locals, "ADMIN");
    const classId = parseId(String((await request.formData()).get("classId") ?? ""));
    const result = classId ? await openDailySession(user, classId) : { error: "Kelas tidak ditemukan." };
    if ("error" in result) return fail(400, { message: result.error } satisfies FormState);
    redirect(303, `/admin/sesi/${result.sessionId}`);
  },
};
