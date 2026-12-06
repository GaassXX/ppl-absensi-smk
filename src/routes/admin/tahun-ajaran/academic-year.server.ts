// I4-02: tahun ajaran dan kedua semesternya (MG-11), dari src/app/admin/tahun-ajaran/actions.ts.
// Bagian yang dipakai halaman tambah dan ubah.
import { and, gte, lte, ne, type SQL } from "drizzle-orm";
import { dbDate, formatDayRange } from "#lib/academic.js";
import { db } from "#lib/server/db.js";
import { academicYears } from "#lib/server/schema.js";
import type { YearDates } from "#lib/validation/academic.js";

export function readYearForm(formData: FormData) {
  return {
    startYear: formData.get("startYear"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    sem1Start: formData.get("sem1Start"),
    sem1End: formData.get("sem1End"),
    sem2Start: formData.get("sem2Start"),
    sem2End: formData.get("sem2End"),
  };
}

/** Tahun ajaran lain yang rentangnya beririsan. */
export async function findOverlap(v: YearDates, exceptId?: number) {
  const conditions: SQL[] = [lte(academicYears.startDate, dbDate(v.endDate)), gte(academicYears.endDate, dbDate(v.startDate))];
  if (exceptId) conditions.push(ne(academicYears.id, exceptId));
  const [row] = await db
    .select({ name: academicYears.name, startDate: academicYears.startDate, endDate: academicYears.endDate })
    .from(academicYears)
    .where(and(...conditions))
    .limit(1);
  return row ?? null;
}

export function overlapMessage(other: { name: string; startDate: Date; endDate: Date }) {
  return `Bentrok dengan tahun ajaran ${other.name} (${formatDayRange(other.startDate, other.endDate)}). Rentang tahun ajaran tidak boleh tumpang tindih.`;
}

export function semesterData(v: YearDates) {
  return [
    { number: 1, startDate: dbDate(v.sem1Start), endDate: dbDate(v.sem1End) },
    { number: 2, startDate: dbDate(v.sem2Start), endDate: dbDate(v.sem2End) },
  ];
}

export function yearSummary(v: YearDates) {
  return `Semester Ganjil ${formatDayRange(v.sem1Start, v.sem1End)}, Semester Genap ${formatDayRange(v.sem2Start, v.sem2End)}.`;
}
