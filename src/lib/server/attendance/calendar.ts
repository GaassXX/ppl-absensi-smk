// Kalender sekolah (MD-07, MG-13), dari src/lib/attendance/calendar.ts. Pemanggil wajib sudah memanggil requireRole.
import { dbDate } from "#lib/academic.js";
import { EVENT_SOURCE_WITH, eventAffects } from "#lib/attendance/source.js";
import { db } from "../db.js";

/** Kegiatan dan hari libur yang berlaku pada tanggal lokal "YYYY-MM-DD", opsional untuk satu kelas. */
export async function getEventsOn(date: string, classId?: number) {
  const day = dbDate(date);
  const events = await db.query.schoolEvents.findMany({
    where: { dateFrom: { lte: day }, dateTo: { gte: day } },
    // Prisma: `[{ type: "asc" }, { name: "asc" }]`. Di Drizzle urutan kunci objek menentukan urutan sortir.
    orderBy: { type: "asc", name: "asc" },
    with: { teacher: { columns: { name: true } }, ...EVENT_SOURCE_WITH },
  });
  return classId === undefined ? events : events.filter((e) => eventAffects(e, classId));
}
