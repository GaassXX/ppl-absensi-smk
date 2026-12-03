// Pilihan untuk form jadwal (I4-07). Pemanggil wajib sudah memanggil requireRole("ADMIN").
import "server-only";
import { prisma } from "@/lib/prisma";
import { compareClasses, gradeLabel, semesterLabel } from "@/lib/academic";
import { getCurrentSemester, getSemesters } from "@/lib/queries/academic";
import { getSubjectOptions, getTeacherOptions } from "@/lib/queries/master-data";

export type SemesterChoice = { value: number; label: string; yearId: number };
export type ClassGroup = { label: string; options: { value: number; label: string }[] };

export async function getScheduleFormData({ subjectId, teacherId }: { subjectId?: number; teacherId?: number } = {}) {
  const [semesters, current, classes, subjects, teachers] = await Promise.all([
    getSemesters(),
    getCurrentSemester(),
    prisma.schoolClass.findMany({ select: { id: true, name: true, grade: true, academicYearId: true } }),
    getSubjectOptions(subjectId),
    getTeacherOptions(),
  ]);

  const semesterChoices: SemesterChoice[] = semesters.map((s) => ({
    value: s.id,
    label: s.id === current?.id ? `${semesterLabel(s)} (berjalan)` : semesterLabel(s),
    yearId: s.academicYearId,
  }));

  // Kelas per tahun ajaran, dikelompokkan per tingkat.
  const classesByYear: Record<number, ClassGroup[]> = {};
  for (const c of classes.sort(compareClasses)) {
    const groups = (classesByYear[c.academicYearId] ??= []);
    const label = `Kelas ${gradeLabel(c.grade)}`;
    let group = groups.find((g) => g.label === label);
    if (!group) groups.push((group = { label, options: [] }));
    group.options.push({ value: c.id, label: c.name });
  }

  // Guru nonaktif tidak ada di pilihan; tetap tampilkan guru jadwal yang sedang diubah.
  let teacherOptions = teachers;
  if (teacherId && !teachers.some((t) => t.value === teacherId)) {
    const teacher = await prisma.teacher.findUnique({ where: { id: teacherId }, select: { name: true } });
    if (teacher) teacherOptions = [{ value: teacherId, label: `${teacher.name} (nonaktif)` }, ...teachers];
  }

  return { semesters: semesterChoices, currentSemesterId: current?.id, classesByYear, subjects, teachers: teacherOptions };
}
