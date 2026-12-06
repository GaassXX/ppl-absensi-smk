// Detail kehadiran satu siswa dari rekap kelas (MG-15), dari src/app/admin/laporan/siswa/[id]/page.tsx.
import { studentHistoryView } from "#lib/server/attendance/history.js";
import { getStudentReport, parsePeriod } from "#lib/server/attendance/report.js";
import { requireRole } from "#lib/server/auth.js";
import { found, requireId } from "#lib/server/params.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, params, url }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), schoolNow().date);
  const report = found(await getStudentReport(id, from, to));
  const { student } = report;

  return {
    from,
    to,
    name: student.name,
    description: `NIS ${student.nis} · ${student.className}`,
    backHref: `/admin/laporan?kelas=${encodeURIComponent(student.className)}&dari=${from}&sampai=${to}`,
    history: studentHistoryView(report),
  };
};
