// Tahun ajaran dan kelas tujuan impor (I4-05). Pemanggil wajib sudah memanggil requireRole("ADMIN").
import "server-only";
import { prisma } from "@/lib/prisma";
import { compareClasses, dbDate, startYearOf } from "@/lib/academic";
import { joinDateFor } from "@/lib/enrollment";
import { schoolNow } from "@/lib/attendance/server";
import type { ImportClass } from "@/lib/validation/student-import";

export type ImportYear = { id: number; name: string; joinDate: string; classes: ImportClass[] };

/** Tahun ajaran yang belum selesai beserta kelasnya. Siswa baru kelas X otomatis berangkatan tahun mulai tahun ajaran. */
export async function getImportYears(): Promise<ImportYear[]> {
  const today = schoolNow().date;
  const years = await prisma.academicYear.findMany({
    where: { endDate: { gte: dbDate(today) } },
    orderBy: { startDate: "asc" },
    select: { id: true, name: true, startDate: true, endDate: true, classes: { select: { id: true, name: true, grade: true } } },
  });
  return years.map((y) => ({
    id: y.id,
    name: y.name,
    joinDate: joinDateFor(y, today)!,
    classes: y.classes.sort(compareClasses).map((c) => ({ id: c.id, name: c.name, defaultEntryYear: c.grade === 10 ? startYearOf(y.name) : null })),
  }));
}
