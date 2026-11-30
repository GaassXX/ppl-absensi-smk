// Kalender sekolah (MD-07). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import { prisma } from "@/lib/prisma";
import { dateOnly } from "./server";
import { eventAffects } from "./source";

/** Kegiatan dan hari libur yang berlaku pada tanggal lokal "YYYY-MM-DD", opsional untuk satu kelas. */
export async function getEventsOn(date: string, className?: string) {
  const day = dateOnly(date);
  const events = await prisma.schoolEvent.findMany({
    where: { dateFrom: { lte: day }, dateTo: { gte: day } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    include: { teacher: { select: { name: true } } },
  });
  return className ? events.filter((e) => eventAffects(e, className)) : events;
}
