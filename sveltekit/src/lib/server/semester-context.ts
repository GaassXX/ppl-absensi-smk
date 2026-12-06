// Semester berjalan di header (I4-02, D-09), dari src/components/layout/semester-context.tsx, supaya
// Admin TU dan Guru BK tahu data semester mana yang sedang dipakai. Saat libur antarsemester, yang
// ditampilkan adalah semester berikutnya. Teksnya disusun di server; tampilannya di semester-context.svelte.
import { formatDay, isoDate, pickCurrent, rangeCovers, semesterLabel } from "#lib/academic.js";
import { getSemesters } from "./queries/academic.js";
import { schoolNow } from "./school-time.js";

export type SemesterContextData = { text: string; warn: boolean };

export async function getSemesterContext(): Promise<SemesterContextData> {
  const semesters = await getSemesters();
  const today = schoolNow().date;
  const current = pickCurrent(semesters, today);
  const next = semesters
    .filter((s) => isoDate(s.startDate) > today)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];

  if (current && rangeCovers(current, today)) return { text: semesterLabel(current), warn: false };
  if (next) return { text: `Libur semester · ${semesterLabel(next)} mulai ${formatDay(next.startDate)}`, warn: false };
  if (current) return { text: `${semesterLabel(current)} sudah berakhir`, warn: true };
  return { text: "Tahun ajaran belum diatur", warn: true };
}
