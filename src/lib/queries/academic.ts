// Query tahun ajaran, semester, kelas, dan riwayat kelas (iterasi 4). Pemanggil wajib sudah memanggil requireRole.
// Aturan murninya ada di src/lib/academic.ts.
import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { compareClasses, enrolledOn, pickCurrent, rangeCovers, semesterLabel } from "@/lib/academic";
import { schoolNow } from "@/lib/attendance/server";

/** Semua tahun ajaran beserta semesternya, terbaru di atas. */
export const getAcademicYears = cache(() =>
  prisma.academicYear.findMany({
    orderBy: { startDate: "desc" },
    include: { semesters: { orderBy: { number: "asc" } } },
  }),
);

/** Tahun ajaran berjalan (D-09): yang memuat hari ini, atau yang terakhir dimulai. */
export const getCurrentAcademicYear = cache(async () => pickCurrent(await getAcademicYears(), schoolNow().date));

/** Pilihan tahun ajaran untuk form dan filter, terbaru di atas: "2026/2027 (berjalan)". */
export async function getAcademicYearOptions() {
  const [years, current] = await Promise.all([getAcademicYears(), getCurrentAcademicYear()]);
  return years.map((y) => ({ value: y.id, label: y.id === current?.id ? `${y.name} (berjalan)` : y.name }));
}

/** Jurusan, urut kode. */
export const getMajors = cache(() => prisma.major.findMany({ orderBy: { code: "asc" } }));

/** Semua semester beserta tahun ajarannya, urut dari yang terbaru. */
export const getSemesters = cache(() =>
  prisma.semester.findMany({
    orderBy: [{ startDate: "desc" }],
    include: { academicYear: { select: { id: true, name: true } } },
  }),
);

/** Semester berjalan (D-09): yang memuat hari ini; saat libur antarsemester, yang terakhir dimulai. */
export const getCurrentSemester = cache(async () => pickCurrent(await getSemesters(), schoolNow().date));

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
  const classes = await prisma.schoolClass.findMany({
    where: { academicYearId: yearId },
    select: { id: true, name: true, grade: true, majorId: true, section: true, homeroomTeacherId: true },
  });
  return classes.sort(compareClasses);
}

/** Pilihan kelas untuk form: `{ value: id, label: nama }`. */
export async function getClassOptions(academicYearId?: number) {
  return (await getClasses(academicYearId)).map((c) => ({ value: c.id, label: c.name }));
}

/** Kelas siswa pada tanggal "YYYY-MM-DD" (default hari ini), atau `null` jika tidak terdaftar. */
export async function getStudentClassOn(studentId: number, date = schoolNow().date) {
  const enrollment = await prisma.classEnrollment.findFirst({
    where: { studentId, ...enrolledOn(date) },
    select: { class: { select: { id: true, name: true, grade: true, academicYearId: true, homeroomTeacherId: true } } },
  });
  return enrollment?.class ?? null;
}

/** Nama kelas saat ini per siswa (untuk daftar), `Map<studentId, namaKelas>`. */
export async function currentClassNames(studentIds: number[], date = schoolNow().date) {
  if (studentIds.length === 0) return new Map<number, string>();
  const rows = await prisma.classEnrollment.findMany({
    where: { studentId: { in: studentIds }, ...enrolledOn(date) },
    select: { studentId: true, class: { select: { name: true } } },
  });
  return new Map(rows.map((r) => [r.studentId, r.class.name]));
}
