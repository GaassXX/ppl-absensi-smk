// MD-04: wali kelas memantau rekap kehadiran murid-muridnya (MG-14), dari src/app/guru/kelas/page.tsx.
import { parseReportKind } from "#lib/attendance/labels.js";
import { getClassReport, parsePeriod } from "#lib/server/attendance/report.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import { countPendingLeaves } from "#lib/server/queries/leave.js";
import { schoolNow } from "#lib/server/school-time.js";
import { getAttentionSettings } from "#lib/server/settings.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const { homeroomClasses } = await requireTeacher(locals);
  if (homeroomClasses.length === 0) return { homeroom: null };

  const requested = url.searchParams.get("kelas")?.trim() ?? "";
  const cls = homeroomClasses.find((c) => c.name === requested) ?? homeroomClasses[0];
  // PU-05: kelas di alamat bukan kelas wali. Datanya tidak ditampilkan, tetapi beri tahu alasannya.
  const notHomeroom = requested !== "" && requested !== cls.name;
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), schoolNow().date);
  const kind = parseReportKind(url.searchParams.get("jenis"));
  const [report, attention, pending] = await Promise.all([
    getClassReport(cls, from, to, kind),
    getAttentionSettings(),
    countPendingLeaves([cls.id]),
  ]);
  return {
    homeroom: {
      classes: homeroomClasses.map((c) => ({ id: c.id, name: c.name })),
      cls: { id: cls.id, name: cls.name },
      requested: notHomeroom ? requested.slice(0, 50) : null,
      from,
      to,
      report,
      kind,
      attention,
      pending,
    },
  };
};
