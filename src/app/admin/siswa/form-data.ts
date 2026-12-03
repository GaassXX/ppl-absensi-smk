// Pilihan kelas untuk form siswa (I4-05). Pemanggil wajib sudah memanggil requireRole("ADMIN").
import "server-only";
import { prisma } from "@/lib/prisma";
import { compareClasses, dbDate, gradeLabel } from "@/lib/academic";
import { joinDateFor } from "@/lib/enrollment";
import { schoolNow } from "@/lib/attendance/server";

export type ClassChoice = { id: number; name: string; yearName: string; joinDate: string; yearStart: string; yearEnd: string };
export type ClassChoiceGroup = { label: string; options: ClassChoice[] };

/**
 * Kelas yang bisa dipilih untuk siswa baru atau pindah kelas: kelas di tahun ajaran yang belum selesai
 * (berjalan dan yang akan datang), dikelompokkan per tahun ajaran dan tingkat.
 */
export async function getClassChoices() {
  const today = schoolNow().date;
  const classes = await prisma.schoolClass.findMany({
    where: { academicYear: { endDate: { gte: dbDate(today) } } },
    select: { id: true, name: true, grade: true, academicYear: { select: { name: true, startDate: true, endDate: true } } },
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
