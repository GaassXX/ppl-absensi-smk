// Query tahun ajaran, semester, kelas, dan riwayat kelas (iterasi 4), dari src/lib/queries/academic.ts.
// Pemanggil wajib sudah memanggil requireRole. Aturan murninya ada di #lib/academic.ts.
//
// Di aplikasi lama sebagian fungsi dibungkus `cache()` dari React supaya query yang sama hanya jalan sekali
// per request. Di sini tidak ada padanannya; query-nya kecil, jadi dibiarkan jalan lagi jika dipanggil dua kali.
import { and, gte, isNull, lte, or, type SQL } from "drizzle-orm";
import { compareClasses, dbDate, enrolledOn, pickCurrent, rangeCovers, semesterLabel } from "#lib/academic.js";
import { db } from "../db.js";
import { classEnrollments } from "../schema.js";
import { schoolNow } from "../school-time.js";

/**
 * Kondisi SQL "riwayat kelas memuat tanggal" untuk query builder (`db.select()`, `db.$count`).
 * Padanan `enrolledOn` (#lib/academic.ts), yang hanya bisa dipakai di `where` relational query.
 */
export function enrollmentCoversSql(date: string): SQL {
  const day = dbDate(date);
  return and(lte(classEnrollments.joinedAt, day), or(isNull(classEnrollments.leftAt), gte(classEnrollments.leftAt, day)))!;
}

/** Semua tahun ajaran beserta semesternya, terbaru di atas. */
export function getAcademicYears() {
  return db.query.academicYears.findMany({
    orderBy: { startDate: "desc" },
    with: { semesters: { orderBy: { number: "asc" } } },
  });
}

/** Tahun ajaran berjalan (D-09): yang memuat hari ini, atau yang terakhir dimulai. */
export async function getCurrentAcademicYear() {
  return pickCurrent(await getAcademicYears(), schoolNow().date);
}

/** Pilihan tahun ajaran untuk form dan filter, terbaru di atas: "2026/2027 (berjalan)". */
export async function getAcademicYearOptions() {
  const years = await getAcademicYears();
  const current = pickCurrent(years, schoolNow().date);
  return years.map((y) => ({ value: y.id, label: y.id === current?.id ? `${y.name} (berjalan)` : y.name }));
}

/** Jurusan, urut kode. */
export function getMajors() {
  return db.query.majors.findMany({ orderBy: { code: "asc" } });
}

/** Semua semester beserta tahun ajarannya, urut dari yang terbaru. */
export function getSemesters() {
  return db.query.semesters.findMany({
    orderBy: { startDate: "desc" },
    with: { academicYear: { columns: { id: true, name: true } } },
  });
}

/** Semester berjalan (D-09): yang memuat hari ini; saat libur antarsemester, yang terakhir dimulai. */
export async function getCurrentSemester() {
  return pickCurrent(await getSemesters(), schoolNow().date);
}

/** Pilihan semester untuk form dan filter: "Semester Ganjil 2026/2027". */
export async function getSemesterOptions() {
  const semesters = await getSemesters();
  return semesters.map((s) => ({ value: s.id, label: semesterLabel(s) }));
}

/** Apakah tanggal "YYYY-MM-DD" berada di dalam rentang semester. */
export function semesterCovers(semester: { startDate: Date; endDate: Date }, date: string) {
  return rangeCovers(semester, date);
}

/** Kelas di tahun ajaran yang memuat tanggal "YYYY-MM-DD" (untuk laporan dengan periode tertentu). */
export async function getClassesOn(date: string) {
  const year = pickCurrent(await getAcademicYears(), date);
  return year ? getClasses(year.id) : [];
}

/** Kelas di satu tahun ajaran (default tahun ajaran berjalan), urut tingkat lalu nama. */
export async function getClasses(academicYearId?: number) {
  const yearId = academicYearId ?? (await getCurrentAcademicYear())?.id;
  if (!yearId) return [];
  const classes = await db.query.classes.findMany({
    where: { academicYearId: yearId },
    columns: { id: true, name: true, grade: true, majorId: true, section: true, homeroomTeacherId: true },
  });
  return classes.sort(compareClasses);
}

/** Pilihan kelas untuk form: `{ value: id, label: nama }`. */
export async function getClassOptions(academicYearId?: number) {
  return (await getClasses(academicYearId)).map((c) => ({ value: c.id, label: c.name }));
}

/** Kelas siswa pada tanggal "YYYY-MM-DD" (default hari ini), atau `null` jika tidak terdaftar. */
export async function getStudentClassOn(studentId: number, date = schoolNow().date) {
  const enrollment = await db.query.classEnrollments.findFirst({
    where: { studentId, ...enrolledOn(date) },
    columns: {},
    with: { class: { columns: { id: true, name: true, grade: true, academicYearId: true, homeroomTeacherId: true } } },
  });
  return enrollment?.class ?? null;
}

/** Nama kelas saat ini per siswa (untuk daftar), `Map<studentId, namaKelas>`. */
export async function currentClassNames(studentIds: number[], date = schoolNow().date) {
  if (studentIds.length === 0) return new Map<number, string>();
  const rows = await db.query.classEnrollments.findMany({
    where: { studentId: { in: studentIds }, ...enrolledOn(date) },
    columns: { studentId: true },
    with: { class: { columns: { name: true } } },
  });
  return new Map(rows.map((r) => [r.studentId, r.class.name]));
}
