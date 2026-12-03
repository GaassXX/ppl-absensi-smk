import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink, EmptyRow } from "@/components/data-list";
import { EVENT_TYPE_LABEL } from "@/components/attendance/calendar-event-list";
import { formatLeaveRange } from "@/components/attendance/leave-badge";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { dateToTime } from "@/lib/schedule-time";
import { classLabel, EVENT_SOURCE_INCLUDE } from "@/lib/attendance/source";
import { addDays } from "@/lib/attendance/report-rules";
import { schoolNow } from "@/lib/attendance/server";

/** MD-07: kalender sekolah. */
export default async function CalendarPage({ searchParams }: PageProps<"/admin/kalender">) {
  await requireRole("ADMIN");
  const showPast = (await searchParams).lalu === "1";
  const today = schoolNow().date;
  const events = await prisma.schoolEvent.findMany({
    where: showPast ? {} : { dateTo: { gte: new Date(`${addDays(today, -30)}T00:00:00Z`) } },
    orderBy: [{ dateFrom: showPast ? "desc" : "asc" }, { id: "asc" }],
    take: 200,
    include: { ...EVENT_SOURCE_INCLUDE, teacher: { select: { name: true } }, _count: { select: { sessions: true } } },
  });

  return (
    <>
      <PageHeader
        title="Kalender Sekolah"
        description="Hari libur dan kegiatan sekolah. Alpa hanya dihitung dari sesi pelajaran yang benar-benar dibuka, jadi kalender ini terutama mencegah sesi dibuka di hari libur dan memberi keterangan di riwayat siswa."
        action={<AddButton href="/admin/kalender/baru" label="Tambah" />}
      />
      <p className="mb-3 text-sm">
        {showPast ? (
          <Link href="/admin/kalender" className="underline underline-offset-4">
            Tampilkan yang akan datang saja
          </Link>
        ) : (
          <Link href="/admin/kalender?lalu=1" className="underline underline-offset-4">
            Tampilkan semua, termasuk yang sudah lewat
          </Link>
        )}
      </p>
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead>Absensi</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.length === 0 && <EmptyRow colSpan={6}>Belum ada hari libur atau kegiatan.</EmptyRow>}
            {events.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap">{formatLeaveRange(e.dateFrom, e.dateTo)}</TableCell>
                <TableCell className="font-medium">
                  <Link href={`/admin/kalender/${e.id}`} className="underline-offset-4 hover:underline">
                    {e.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant={e.type === "LIBUR" ? "secondary" : "info"}>{EVENT_TYPE_LABEL[e.type]}</Badge>
                </TableCell>
                <TableCell className="max-w-56 whitespace-normal">{classLabel(e.classes.length ? e.classes.map((c) => c.class) : null)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {e.teacher && e.startTime && e.endTime
                    ? `${e.teacher.name} · ${dateToTime(e.startTime)}-${dateToTime(e.endTime)} · ${e._count.sessions} sesi`
                    : "-"}
                </TableCell>
                <TableCell className="text-right">
                  <EditLink href={`/admin/kalender/${e.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
