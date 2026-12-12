// Rekap kehadiran per kelas untuk Admin TU (FR-16, MG-15), dari src/app/admin/laporan/page.tsx.
import { parseReportKind } from "#lib/attendance/labels.js";
import { getClassReport, parsePeriod } from "#lib/server/attendance/report.js";
import { requireRole } from "#lib/server/auth.js";
import { getClassesOn } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), schoolNow().date);
  // Kelas dari tahun ajaran periode yang dipilih, agar rekap tahun lalu tetap bisa dibuka.
  const classes = await getClassesOn(to);
  const kelas = url.searchParams.get("kelas");
  const selected = (kelas && classes.find((c) => c.name === kelas)) || classes[0];
  // D-28: rekap per pelajaran (bawaan) atau rekap harian dari absen harian wali kelas.
  const kind = parseReportKind(url.searchParams.get("jenis"));
  const report = selected ? await getClassReport(selected, from, to, kind) : null;
  const jenis: Record<string, string> = kind === "HARIAN" ? { jenis: "harian" } : {};

  return {
    from,
    to,
    classNames: classes.map((c) => c.name),
    selectedName: selected?.name ?? "",
    report,
    kind,
    jenis,
    /** Query alamat unduhan Excel: kelas, periode, dan jenis rekap yang sedang dibuka. */
    excelQuery: new URLSearchParams({ kelas: selected?.name ?? "", dari: from, sampai: to, ...jenis }).toString(),
  };
};
