// FR-02, I4-05: bagian yang dipakai beberapa halaman siswa (MG-12), dari src/app/admin/siswa/actions.ts dan
// form-data.ts. Pemanggil wajib sudah memanggil requireRole("ADMIN").
import { compareClasses, dbDate, gradeLabel } from "#lib/academic.js";
import { joinDateFor } from "#lib/enrollment.js";
import { db } from "#lib/server/db.js";
import { getCurrentAcademicYear } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { ClassChoiceGroup } from "./class-field.svelte";

export function readStudentForm(formData: FormData) {
  return {
    nis: formData.get("nis"),
    nisn: formData.get("nisn"),
    name: formData.get("name"),
    gender: formData.get("gender"),
    entryYear: formData.get("entryYear"),
    classId: formData.get("classId"),
    parentId: formData.get("parentId"),
    password: formData.get("password"),
  };
}

/** NIS dipakai juga sebagai username, jadi harus unik di kedua tabel. */
export async function nisTaken(nis: string, exceptStudentId?: number) {
  const [student, user] = await Promise.all([
    db.query.students.findFirst({ where: { nis }, columns: { id: true } }),
    db.query.users.findFirst({ where: { username: nis }, columns: {}, with: { student: { columns: { id: true } } } }),
  ]);
  if (student && student.id !== exceptStudentId) return true;
  if (user && (exceptStudentId === undefined || user.student?.id !== exceptStudentId)) return true;
  return false;
}

export async function nisnOwner(nisn: string | undefined, exceptStudentId?: number) {
  if (!nisn) return null;
  const owner = await db.query.students.findFirst({ where: { nisn }, columns: { id: true, name: true } });
  return owner && owner.id !== exceptStudentId ? owner : null;
}

export async function parentExists(parentId: number | undefined) {
  if (!parentId) return true;
  return !!(await db.query.parents.findFirst({ where: { id: parentId }, columns: { id: true } }));
}

/** Tujuan setelah simpan: daftar siswa kelas itu jika kelasnya di tahun ajaran berjalan. */
export async function listHref(cls: { name: string; academicYearId: number }) {
  const current = await getCurrentAcademicYear();
  return current?.id === cls.academicYearId
    ? `/admin/siswa?kelas=${encodeURIComponent(cls.name)}`
    : `/admin/siswa?tahun=${cls.academicYearId}`;
}

/**
 * Kelas yang bisa dipilih untuk siswa baru atau pindah kelas: kelas di tahun ajaran yang belum selesai
 * (berjalan dan yang akan datang), dikelompokkan per tahun ajaran dan tingkat.
 */
export async function getClassChoices() {
  const today = schoolNow().date;
  const classes = await db.query.classes.findMany({
    where: { academicYear: { endDate: { gte: dbDate(today) } } },
    columns: { id: true, name: true, grade: true },
    with: { academicYear: { columns: { name: true, startDate: true, endDate: true } } },
  });
  classes.sort((a, b) => a.academicYear.startDate.getTime() - b.academicYear.startDate.getTime() || compareClasses(a, b));
  const multipleYears = new Set(classes.map((c) => c.academicYear.name)).size > 1;

  const groups: ClassChoiceGroup[] = [];
  for (const c of classes) {
    const label = multipleYears ? `${c.academicYear.name} · Kelas ${gradeLabel(c.grade)}` : `Kelas ${gradeLabel(c.grade)}`;
    let group = groups.at(-1);
    if (group?.label !== label) groups.push((group = { label, options: [] }));
    group.options.push({
      id: c.id,
      name: c.name,
      yearName: c.academicYear.name,
      joinDate: joinDateFor(c.academicYear, today)!,
      yearStart: c.academicYear.startDate.toISOString().slice(0, 10),
      yearEnd: c.academicYear.endDate.toISOString().slice(0, 10),
    });
  }
  return groups;
}
