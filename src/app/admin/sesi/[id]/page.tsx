import { notFound } from "next/navigation";
import { BackLink } from "@/components/data-list";
import { AutoRefresh } from "@/components/attendance/auto-refresh";
import { RosterView } from "@/components/attendance/roster-view";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";
import { parseId } from "@/lib/params";
import { formatDate, formatTime, zonedParts } from "@/lib/time";
import { attendanceStatus, canRecordManual, onTimeDeadline } from "@/lib/attendance/rules";
import { isSessionOpen, lessonTimes, schoolNow } from "@/lib/attendance/server";
import { getSessionRoster } from "@/lib/attendance/roster";
import { SESSION_SOURCE_INCLUDE, classLabel, sessionClasses, sessionHeading, sessionHours } from "@/lib/attendance/source";

/** Admin melihat daftar hadir sesi mana pun (tanpa QR Code) dan bisa mengisi absen manual sebagai cadangan. */
export default async function AdminSessionPage({ params }: PageProps<"/admin/sesi/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const session = await prisma.attendanceSession.findUnique({
    where: { id },
    include: { ...SESSION_SOURCE_INCLUDE, teacher: { select: { name: true } } },
  });
  if (!session) notFound();

  const open = isSessionOpen(session);
  const roster = await getSessionRoster(session);
  const tz = config.timezone;
  const hours = sessionHours(session);
  const classes = sessionClasses(session);
  const canManual = canRecordManual(zonedParts(session.openedAt, tz).date, schoolNow().date);
  const onTimeUntil = formatTime(onTimeDeadline(session.openedAt, config.lateAfterMinutes), tz, { seconds: true });

  return (
    <>
      {open && <AutoRefresh seconds={10} />}
      <BackLink href={session.eventId ? `/admin/kalender/${session.eventId}` : "/admin"} label={session.eventId ? "Kegiatan" : "Dashboard"} />
      <PageHeader
        title={sessionHeading(session)}
        description={`${session.teacher.name} · ${formatDate(session.openedAt, tz)} · ${hours.start}-${hours.end} · dibuka ${formatTime(session.openedAt, tz, { seconds: true })} · tepat waktu sampai ${onTimeUntil} · ${open ? "aktif" : "berakhir"}`}
      />
      <RosterView
        {...roster}
        open={open}
        className={classLabel(classes)}
        checkoutOpensAt={lessonTimes(session).opensAt}
        showClass={classes === null || classes.length > 1}
        manual={canManual ? { sessionId: session.id, defaultStatus: attendanceStatus(session.openedAt, new Date(), config.lateAfterMinutes) } : undefined}
      />
    </>
  );
}
