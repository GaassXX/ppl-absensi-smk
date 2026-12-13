// Guru BK melihat rekap semua kelas, hanya baca (MG-14), dari src/app/bk/rekap/page.tsx. Tab Harian untuk rekap absen
// harian wali kelas (D-28), sama dengan Laporan admin dan Kelas Saya.
import { parseReportKind } from "#lib/attendance/labels.js";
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
  const kind = parseReportKind(url.searchParams.get("jenis"));
  const jenis: Record<string, string> = kind === "HARIAN" ? { jenis: "harian" } : {};
  const [report, attention] = await Promise.all([
    selected ? getClassReport(selected, from, to, kind) : null,
    getAttentionSettings(),
  ]);
  return {
    kind,
    jenis,
    from,
    to,
    classNames: classes.map((c) => c.name),
    selectedName: selected?.name ?? "",
    report,
    attention,
  };
};
