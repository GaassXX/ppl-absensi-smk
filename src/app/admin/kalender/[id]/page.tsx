import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink, EmptyRow } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { LiveBadge } from "@/components/attendance/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";
import { parseId } from "@/lib/params";
import { dateToTime } from "@/lib/schedule-time";
import { formatDate, formatTime } from "@/lib/time";
import { getClassNames, getTeacherOptions } from "@/lib/queries/master-data";
import { isSessionOpen, schoolNow } from "@/lib/attendance/server";
import { deleteEvent, updateEvent } from "../actions";
import { EventForm } from "../event-form";

export default async function EditEventPage({ params }: PageProps<"/admin/kalender/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const [event, classNames, teacherOptions] = await Promise.all([
    prisma.schoolEvent.findUnique({
      where: { id },
      include: {
        sessions: {
          orderBy: { openedAt: "desc" },
          include: { teacher: { select: { name: true } }, _count: { select: { attendances: true } } },
        },
      },
    }),
    getClassNames(),
    getTeacherOptions(),
  ]);
  if (!event) notFound();
  const tz = config.timezone;
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  return (
    <>
      <BackLink href="/admin/kalender" label="Kalender" />
      <PageHeader title={event.name} description={event.type === "LIBUR" ? "Hari libur" : "Kegiatan sekolah"} />
      <div className="flex flex-col gap-8">
        {event.type === "KEGIATAN" && (
          <section className="flex flex-col gap-2" aria-labelledby="sessions-heading">
            <h2 id="sessions-heading" className="text-lg font-semibold">
              Kehadiran kegiatan
            </h2>
            <p className="text-sm text-muted-foreground">Dicatat terpisah dari rekap pelajaran. Klik sesi untuk melihat daftar hadir.</p>
            <div className="surface overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Dibuka</TableHead>
                    <TableHead>Penanggung jawab</TableHead>
                    <TableHead>Siswa hadir</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {event.sessions.length === 0 && <EmptyRow colSpan={4}>Belum ada sesi kegiatan yang dibuka.</EmptyRow>}
                  {event.sessions.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Link href={`/admin/sesi/${s.id}`} className="font-medium underline-offset-4 hover:underline">
                          {formatDate(s.openedAt, tz)}
                        </Link>
                        {isSessionOpen(s) && <LiveBadge />}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatTime(s.openedAt, tz)}</TableCell>
                      <TableCell className="text-muted-foreground">{s.teacher.name}</TableCell>
                      <TableCell className="tabular-nums">{s._count.attendances}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        )}

        <EventForm
          action={updateEvent.bind(null, id)}
          classNames={[...new Set([...classNames, ...event.classNames])]}
          teacherOptions={teacherOptions}
          today={schoolNow().date}
          event={{
            name: event.name,
            type: event.type,
            dateFrom: iso(event.dateFrom),
            dateTo: iso(event.dateTo),
            classNames: event.classNames,
            teacherId: event.teacherId,
            startTime: event.startTime ? dateToTime(event.startTime) : null,
            endTime: event.endTime ? dateToTime(event.endTime) : null,
            latitude: event.latitude?.toString() ?? null,
            longitude: event.longitude?.toString() ?? null,
            radiusM: event.radiusM,
          }}
        />

        {event.sessions.length === 0 && (
          <div className="max-w-xl">
            <ConfirmActionButton action={deleteEvent.bind(null, id)} label="Hapus dari kalender" confirmLabel="Hapus entri kalender ini?" variant="destructive" />
          </div>
        )}
      </div>
    </>
  );
}
