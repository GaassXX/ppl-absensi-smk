// Guru BK melihat rekap semua kelas, hanya baca (MG-14), dari src/app/bk/rekap/page.tsx.
import { getClassReport, parsePeriod } from "#lib/server/attendance/report.js";
import { requireRole } from "#lib/server/auth.js";
import { getClassesOn } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { getAttentionSettings } from "#lib/server/settings.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "COUNSELOR");
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), schoolNow().date);
  // Kelas dari tahun ajaran periode yang dipilih, agar rekap tahun lalu tetap bisa dibuka.
  const classes = await getClassesOn(to);
  const kelas = url.searchParams.get("kelas");
  const selected = (kelas && classes.find((c) => c.name === kelas)) || classes[0];
  const [report, attention] = await Promise.all([selected ? getClassReport(selected, from, to) : null, getAttentionSettings()]);
  return {
    from,
    to,
    classNames: classes.map((c) => c.name),
    selectedName: selected?.name ?? "",
    report,
    attention,
  };
};
