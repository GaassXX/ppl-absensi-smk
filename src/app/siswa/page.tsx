import Link from "next/link";
import { CalendarX2, PartyPopper, QrCode } from "lucide-react";
import { AttendanceBadge, LiveBadge } from "@/components/attendance/status-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/dal";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";
import { dateToTime } from "@/lib/schedule-time";
import { formatDate, formatTime } from "@/lib/time";
import { dateOnly, isSessionOpen, lessonTimes, schoolNow } from "@/lib/attendance/server";
import { onTimeDeadline } from "@/lib/attendance/rules";
import { leaveFor, rosterStatus } from "@/lib/attendance/report-rules";
import { LEAVE_TYPE_LABEL } from "@/components/attendance/leave-badge";
import { getEventsOn } from "@/lib/attendance/calendar";
import { SESSION_SOURCE_INCLUDE, SCHEDULE_SOURCE_INCLUDE, includesClass, sessionClasses, sessionHours } from "@/lib/attendance/source";
import { getStudentClassOn } from "@/lib/queries/academic";

export default async function StudentHomePage() {
  const user = await requireRole("STUDENT");
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: user.id }, select: { id: true } });
  const now = schoolNow();
  const sessionDate = dateOnly(now.date);
  const tz = config.timezone;
  // Iterasi 4: kelas siswa hari ini dari riwayat kelas.
  const cls = await getStudentClassOn(student.id, now.date);

  const [allEvents, eventSessions, leaves] = await Promise.all([
    getEventsOn(now.date, cls?.id),
    prisma.attendanceSession.findMany({
      where: { eventId: { not: null }, sessionDate },
      orderBy: { openedAt: "asc" },
      include: { ...SESSION_SOURCE_INCLUDE, teacher: { select: { name: true } }, attendances: { where: { studentId: student.id } } },
    }),
    prisma.leaveRequest.findMany({
      where: { studentId: student.id, status: { in: ["APPROVED", "PENDING"] }, dateFrom: { lte: dateOnly(now.date) }, dateTo: { gte: dateOnly(now.date) } },
      select: { studentId: true, type: true, status: true, dateFrom: true, dateTo: true },
    }),
  ]);
  // PU-08: izin/sakit/dispensasi hari ini, dengan urutan yang sama seperti daftar hadir guru.
  const leave = leaveFor(leaves, student.id, now.date);
  // Tanpa kelas, hanya kegiatan untuk semua kelas yang relevan.
  const events = cls ? allEvents : allEvents.filter((e) => e.classes.length === 0);
  const myEventSessions = cls ? eventSessions.filter((s) => includesClass(sessionClasses(s), cls.id)) : [];
  const holiday = events.find((e) => e.type === "LIBUR");

  // Jadwal aktif kelasnya hari ini, di semester yang memuat hari ini (D-07).
  const schedules = cls
    ? await prisma.schedule.findMany({
        where: {
          classId: cls.id,
          day: now.weekday,
          isActive: true,
          semester: { startDate: { lte: sessionDate }, endDate: { gte: sessionDate } },
        },
        orderBy: { startTime: "asc" },
        include: {
          ...SCHEDULE_SOURCE_INCLUDE,
          teacher: { select: { name: true } },
          sessions: {
            where: { sessionDate },
            take: 1,
            include: { attendances: { where: { studentId: student.id } } },
          },
        },
      })
    : [];

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="bg-dots pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="relative flex flex-col gap-4">
          <div>
            <p className="text-sm text-primary-foreground/75">{formatDate(now.now, tz)}</p>
            <h1 className="mt-1 text-2xl font-bold">Halo, {user.name}</h1>
            <p className="mt-0.5 text-sm text-primary-foreground/80">{cls ? `Kelas ${cls.name}` : "Belum terdaftar di kelas"}</p>
          </div>
          <Link
            href="/siswa/absen"
            className={cn(buttonVariants({ size: "lg" }), "h-14 bg-white text-base text-primary shadow-md hover:bg-white/90")}
          >
            <QrCode aria-hidden className="size-5" />
            Scan QR untuk absen
          </Link>
        </div>
      </section>

      {events.length > 0 && (
        <section className="flex flex-col gap-2" aria-label="Kalender sekolah hari ini" data-testid="today-events">
          {events.map((e) => {
            const Icon = e.type === "LIBUR" ? CalendarX2 : PartyPopper;
            return (
              <p key={e.id} className="surface flex items-center gap-3 p-3 text-sm">
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                <span>
                  <strong>{e.type === "LIBUR" ? "Libur" : "Kegiatan"}: {e.name}</strong>
                  {e.type === "LIBUR" ? " · tidak ada pelajaran untuk kelas Anda hari ini." : e.teacherId ? " · kehadiran dicatat lewat QR dari guru penanggung jawab." : ""}
                </span>
              </p>
            );
          })}
        </section>
      )}

      {leave && (
        <p className="surface border-info/40 bg-info/5 p-3 text-sm" data-testid="today-leave">
          {leave.status === "APPROVED" ? (
            <>
              Hari ini Anda tercatat <strong>{LEAVE_TYPE_LABEL[leave.type]}</strong>. Pelajaran yang tidak Anda hadiri tidak dihitung alpa.
            </>
          ) : (
            <>
              Pengajuan <strong>{LEAVE_TYPE_LABEL[leave.type].toLowerCase()}</strong> untuk hari ini masih menunggu konfirmasi wali kelas. Jika
              ditolak, pelajaran yang tidak Anda hadiri dihitung alpa.
            </>
          )}
        </p>
      )}

      {myEventSessions.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Kegiatan hari ini</h2>
          {myEventSessions.map((s) => {
            const attendance = s.attendances[0];
            const open = isSessionOpen(s, now.now);
            const hours = sessionHours(s);
            const status = rosterStatus(attendance, leave);
            return (
              <Card key={s.id} size="sm" className={open && status === "BELUM" ? "ring-2 ring-primary/40" : undefined}>
                <CardHeader className="grid-cols-[auto_1fr] gap-x-3">
                  <div className="row-span-2 flex w-14 flex-col items-center justify-center rounded-lg bg-muted py-1.5 text-sm leading-tight tabular-nums">
                    <span className="font-semibold">{hours.start}</span>
                    <span className="text-muted-foreground">{hours.end}</span>
                  </div>
                  <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                    {s.event?.name}
                    {status !== "BELUM" ? (
                      <AttendanceBadge status={status} />
                    ) : open ? (
                      <LiveBadge label="Sesi dibuka, silakan absen" />
                    ) : (
                      <AttendanceBadge status="BELUM" ended />
                    )}
                  </CardTitle>
                  <CardDescription>Penanggung jawab: {s.teacher.name}</CardDescription>
                </CardHeader>
                {(attendance || !leave) && <OnTimeNote openedAt={s.openedAt} attendance={attendance} open={open} />}
              </Card>
            );
          })}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Pelajaran hari ini</h2>
        {holiday && schedules.length > 0 && <Badge variant="secondary">Libur: {holiday.name}</Badge>}
        {schedules.length === 0 && (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            {cls ? "Tidak ada jadwal pelajaran hari ini." : "Anda belum terdaftar di kelas mana pun. Hubungi Admin TU atau wali kelas."}
          </p>
        )}
        {schedules.map((s) => {
          const session = s.sessions[0];
          const attendance = session?.attendances[0];
          const open = session ? isSessionOpen(session, now.now) : false;
          const status = rosterStatus(attendance, leave);
          return (
            <Card key={s.id} size="sm" className={open && status === "BELUM" ? "ring-2 ring-primary/40" : undefined}>
              <CardHeader className="grid-cols-[auto_1fr] gap-x-3">
                <div className="row-span-2 flex w-14 flex-col items-center justify-center rounded-lg bg-muted py-1.5 text-sm leading-tight tabular-nums">
                  <span className="font-semibold">{dateToTime(s.startTime)}</span>
                  <span className="text-muted-foreground">{dateToTime(s.endTime)}</span>
                </div>
                <CardTitle className="flex flex-wrap items-center justify-between gap-2">
                  {s.subject.name}
                  {status !== "BELUM" ? (
                    <AttendanceBadge status={status} />
                  ) : open ? (
                    <LiveBadge label="Sesi dibuka, silakan absen" />
                  ) : session ? (
                    <AttendanceBadge status="BELUM" ended />
                  ) : null}
                </CardTitle>
                <CardDescription>{s.teacher.name}</CardDescription>
              </CardHeader>
              {attendance && (
                <CardContent className="text-sm text-muted-foreground">
                  <p className="rounded-lg bg-muted/60 px-3 py-2" data-testid="lesson-checkout">
                    Masuk {formatTime(attendance.checkInAt!, tz)}
                    {attendance.method === "MANUAL"
                      ? " · dicatat manual oleh guru"
                      : attendance.checkOutAt
                      ? ` · Selesai ${formatTime(attendance.checkOutAt, tz)}`
                      : open
                        ? ` · Absen selesai mulai ${formatTime(lessonTimes({ openedAt: session.openedAt, schedule: s, event: null }).opensAt, tz)}`
                        : " · Tidak absen selesai"}
                  </p>
                </CardContent>
              )}
              {session && (attendance || !leave) && <OnTimeNote openedAt={session.openedAt} attendance={attendance} open={open} />}
            </Card>
          );
        })}
      </section>
    </div>
  );
}

/**
 * PU-04: jam batas tepat waktu, agar siswa tahu kapan harus absen dan kenapa tercatat Terlambat.
 * Batasnya dihitung sampai detik dari jam sesi dibuka, sama dengan aturan saat absen disimpan.
 */
function OnTimeNote({
  openedAt,
  attendance,
  open,
}: {
  openedAt: Date;
  attendance?: { status: string; method: string; checkInAt: Date | null };
  open: boolean;
}) {
  const tz = config.timezone;
  const until = formatTime(onTimeDeadline(openedAt, config.lateAfterMinutes), tz, { seconds: true });

  if (!attendance) {
    if (!open) return null;
    return (
      <CardContent className="text-sm">
        <p className="rounded-lg bg-warning/10 px-3 py-2" data-testid="on-time-hint">
          Absen paling lambat pukul <strong className="tabular-nums">{until}</strong> agar tidak terlambat.
        </p>
      </CardContent>
    );
  }
  // Status dari absen manual ditentukan guru, jadi batas jam tidak berlaku.
  if (attendance.status !== "TERLAMBAT" || attendance.method === "MANUAL" || !attendance.checkInAt) return null;
  return (
    <CardContent className="text-sm text-muted-foreground">
      <p className="rounded-lg bg-warning/10 px-3 py-2" data-testid="on-time-hint">
        Anda absen masuk pukul <span className="tabular-nums">{formatTime(attendance.checkInAt, tz, { seconds: true })}</span>, lewat dari
        batas tepat waktu <strong className="tabular-nums">{until}</strong> ({config.lateAfterMinutes} menit setelah sesi dibuka pukul{" "}
        <span className="tabular-nums">{formatTime(openedAt, tz, { seconds: true })}</span>).
      </p>
    </CardContent>
  );
}
