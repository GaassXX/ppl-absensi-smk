// Kalender sekolah (MD-07). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import { prisma } from "@/lib/prisma";
import { dateOnly } from "./server";
import { EVENT_SOURCE_INCLUDE, eventAffects } from "./source";

/** Kegiatan dan hari libur yang berlaku pada tanggal lokal "YYYY-MM-DD", opsional untuk satu kelas. */
export async function getEventsOn(date: string, classId?: number) {
  const day = dateOnly(date);
  const events = await prisma.schoolEvent.findMany({
    where: { dateFrom: { lte: day }, dateTo: { gte: day } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    include: { teacher: { select: { name: true } }, ...EVENT_SOURCE_INCLUDE },
  });
  return classId === undefined ? events : events.filter((e) => eventAffects(e, classId));
}
