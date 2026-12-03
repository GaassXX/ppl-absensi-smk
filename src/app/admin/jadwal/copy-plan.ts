// Rencana salin jadwal (I4-07), dipakai halaman pratinjau dan action supaya hasilnya sama.
// Pemanggil wajib sudah memanggil requireRole("ADMIN").
import "server-only";
import { prisma } from "@/lib/prisma";
import { dateToTime } from "@/lib/schedule-time";
import { planScheduleCopy, type CopySource } from "@/lib/schedule-plan";

/** Rencana salin jadwal: dipakai halaman pratinjau dan action di atas, supaya hasilnya sama. */
export async function buildCopyPlan(targetId: number, sourceId: number) {
  if (targetId === sourceId) return { error: "Semester sumber dan tujuan tidak boleh sama." } as const;
  const [target, source] = await Promise.all([
    prisma.semester.findUnique({ where: { id: targetId }, include: { academicYear: { select: { id: true, name: true } } } }),
    prisma.semester.findUnique({ where: { id: sourceId }, include: { academicYear: { select: { id: true, name: true } } } }),
  ]);
  if (!target || !source) return { error: "Semester tidak ditemukan." } as const;

  const [sources, existing, targetClasses] = await Promise.all([
    prisma.schedule.findMany({
      where: { semesterId: sourceId, isActive: true },
      include: {
        class: { select: { name: true } },
        subject: { select: { name: true, isActive: true } },
        teacher: { select: { name: true, user: { select: { isActive: true } } } },
      },
    }),
    prisma.schedule.findMany({ where: { semesterId: targetId, isActive: true } }),
    prisma.schoolClass.findMany({ where: { academicYearId: target.academicYearId }, select: { id: true, name: true } }),
  ]);
  const copySources: CopySource[] = sources.map((s) => ({
    id: s.id,
    classId: s.classId,
    className: s.class.name,
    subjectId: s.subjectId,
    subjectName: s.subject.name,
    subjectActive: s.subject.isActive,
    teacherId: s.teacherId,
    teacherName: s.teacher.name,
    teacherActive: s.teacher.user.isActive,
    day: s.day,
    start: dateToTime(s.startTime),
    end: dateToTime(s.endTime),
  }));
  const result = planScheduleCopy(copySources, {
    sameYear: target.academicYearId === source.academicYearId,
    targetClasses,
    existing: existing.map((e) => ({ ...e, start: dateToTime(e.startTime), end: dateToTime(e.endTime) })),
  });
  return { target, source, result, sources: new Map(copySources.map((s) => [s.id, s])) };
}
