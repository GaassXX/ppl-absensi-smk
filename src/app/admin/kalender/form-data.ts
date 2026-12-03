// Pilihan untuk form libur/kegiatan (I4-08). Pemanggil wajib sudah memanggil requireRole("ADMIN").
import "server-only";
import { prisma } from "@/lib/prisma";
import { compareClasses, isoDate } from "@/lib/academic";
import { getTeacherOptions } from "@/lib/queries/master-data";
import type { YearClasses } from "./event-form";

export async function getEventFormData(teacherId?: number | null) {
  const [years, teachers] = await Promise.all([
    prisma.academicYear.findMany({
      orderBy: { startDate: "asc" },
      select: { id: true, name: true, startDate: true, endDate: true, classes: { select: { id: true, name: true, grade: true } } },
    }),
    getTeacherOptions(),
  ]);

  const yearClasses: YearClasses[] = years.map((y) => ({
    id: y.id,
    name: y.name,
    startDate: isoDate(y.startDate),
    endDate: isoDate(y.endDate),
    classes: y.classes.sort(compareClasses),
  }));

  // Guru nonaktif tidak ada di pilihan; tetap tampilkan penanggung jawab kegiatan yang sedang diubah.
  let teacherOptions = teachers;
  if (teacherId && !teachers.some((t) => t.value === teacherId)) {
    const teacher = await prisma.teacher.findUnique({ where: { id: teacherId }, select: { name: true } });
    if (teacher) teacherOptions = [{ value: teacherId, label: `${teacher.name} (nonaktif)` }, ...teachers];
  }

  return { years: yearClasses, teacherOptions };
}
