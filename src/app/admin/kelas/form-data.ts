// Data pilihan untuk form kelas. Pemanggil wajib sudah memanggil requireRole("ADMIN").
import "server-only";
import { prisma } from "@/lib/prisma";
import { getAcademicYearOptions, getMajors } from "@/lib/queries/academic";
import { getTeacherOptions } from "@/lib/queries/master-data";

export async function getClassFormData(exceptClassId?: number) {
  const [years, majors, teachers, homerooms] = await Promise.all([
    getAcademicYearOptions(),
    getMajors(),
    getTeacherOptions(),
    prisma.schoolClass.findMany({
      where: { homeroomTeacherId: { not: null }, id: exceptClassId ? { not: exceptClassId } : undefined },
      select: { name: true, academicYearId: true, homeroomTeacherId: true },
    }),
  ]);
  const homeroomsByYear: Record<number, Record<number, string[]>> = {};
  for (const c of homerooms) {
    const byTeacher = (homeroomsByYear[c.academicYearId] ??= {});
    (byTeacher[c.homeroomTeacherId!] ??= []).push(c.name);
  }
  return { years, majors, teachers, homeroomsByYear };
}
