import Link from "next/link";
import { CalendarX2, FileText, PartyPopper, QrCode } from "lucide-react";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { AutoRefresh } from "@/components/attendance/auto-refresh";
import { LiveBadge } from "@/components/attendance/status-badge";
import { LeaveNote, ProgressBar } from "@/components/attendance/today-overview";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/homeroom";
import { config } from "@/lib/config";
import { DAY_LABELS, dateToTime } from "@/lib/schedule-time";
import { formatDate, hhmmToMinutes } from "@/lib/time";
import { holidayFor, sessionWindow } from "@/lib/attendance/rules";
import { dateOnly, isSessionOpen, schoolNow } from "@/lib/attendance/server";
import { getTodayOverview } from "@/lib/attendance/dashboard";
import { getEventsOn } from "@/lib/attendance/calendar";
import { classLabel } from "@/lib/attendance/source";
import { enrolledOn, formatDay, rangeCovers, semesterLabel } from "@/lib/academic";
import { getCurrentSemester } from "@/lib/queries/academic";
import { openEventSession, openSession } from "./actions";

export default async function TeacherHomePage() {
  const { user, teacherId, homeroomClasses } = await requireTeacher();
  const teacher = { id: teacherId };
  const now = schoolNow();
  const sessionDate = dateOnly(now.date);
  const homeroomIds = homeroomClasses.map((c) => c.id);

  const [events, pendingLeaves, semester] = await Promise.all([
    getEventsOn(now.date),
    homeroomIds.length
      ? prisma.leaveRequest.count({
          where: { status: "PENDING", student: { enrollments: { some: { classId: { in: homeroomIds }, ...enrolledOn(now.date) } } } },
        })
      : Promise.resolve(0),
    getCurrentSemester(),
  ]);
  // Hari ini di dalam semester berjalan? Di luar itu (libur antarsemester) sesi pelajaran tidak bisa dibuka.
  const inSemester = !!semester && rangeCovers(semester, now.date);
  const myEvents = events.filter((e) => e.type === "KEGIATAN" && e.teacherId === teacherId && e.startTime && e.endTime);
  const myEventSessions = myEvents.length
    ? await prisma.attendanceSession.findMany({
        where: { eventId: { in: myEvents.map((e) => e.id) }, sessionDate },
        orderBy: { openedAt: "desc" },
      })
    : [];

  // Iterasi 4 (D-07): hanya jadwal aktif di semester berjalan.
  const schedules = semester
    ? await prisma.schedule.findMany({
        where: { teacherId: teacher.id, semesterId: semester.id, isActive: true },
        orderBy: [{ day: "asc" }, { startTime: "asc" }],
        include: {
          class: { select: { id: true, name: true } },
          subject: { select: { name: true } },
          sessions: { where: { sessionDate }, take: 1 },
        },
      })
    : [];
  const today = inSemester ? schedules.filter((s) => s.day === now.weekday) : [];
  const otherClassIds = [...new Set(today.map((s) => s.classId))].filter((id) => !homeroomIds.includes(id));
  const [overview, otherClasses] = await Promise.all([
    getTodayOverview({ teacherId: teacher.id }),
    otherClassIds.length
      ? prisma.schoolClass.findMany({ where: { id: { in: otherClassIds } }, select: { id: true, homeroomTeacher: { select: { name: true } } } })
      : Promise.resolve([]),
  ]);
  const statsBySession = new Map(overview.sessions.map((s) => [s.id, s]));
  const homeroomName = new Map(otherClasses.flatMap((c) => (c.homeroomTeacher ? [[c.id, c.homeroomTeacher.name] as const] : [])));

  return (
    <div className="flex flex-col gap-6">
      {overview.totals.activeSessions > 0 && <AutoRefresh seconds={10} />}
      <section className="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="bg-dots pointer-events-none absolute inset-0" aria-hidden />
        <div className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="relative">
          <p className="text-sm text-primary-foreground/75">{formatDate(now.now, config.timezone)}</p>
          <h1 className="mt-1 text-2xl font-bold">Halo, {user.name}</h1>
          <p className="mt-0.5 text-sm text-primary-foreground/80">
            {!inSemester ? "Di luar semester berjalan." : today.length === 0 ? "Tidak ada jadwal mengajar hari ini." : `${today.length} jadwal mengajar hari ini`}
            {overview.totals.activeSessions > 0 && ` · ${overview.totals.activeSessions} sesi aktif`}
          </p>
        </div>
      </section>

      {pendingLeaves > 0 && (
        <Link href="/guru/izin" className="surface flex items-center gap-3 border-warning/40 bg-warning/5 p-4 text-sm hover:bg-warning/10">
          <FileText className="size-5 shrink-0 text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning" aria-hidden />
          <span>
            <strong>{pendingLeaves}</strong> pengajuan izin/sakit dari kelas wali Anda menunggu konfirmasi.
          </span>
        </Link>
      )}

      {events.length > 0 && (
        <section className="flex flex-col gap-2" aria-label="Kalender sekolah hari ini" data-testid="today-events">
          {events.map((e) => {
            const Icon = e.type === "LIBUR" ? CalendarX2 : PartyPopper;
            return (
              <p key={e.id} className="surface flex items-center gap-3 p-3 text-sm">
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                <span>
                  <strong>
                    {e.type === "LIBUR" ? "Libur" : "Kegiatan"}: {e.name}
                  </strong>{" "}
                  · {classLabel(e.classes.length ? e.classes.map((c) => c.class) : null)}
                  {e.type === "LIBUR" && " · sesi pelajaran tidak bisa dibuka"}
                </span>
              </p>
            );
          })}
        </section>
      )}

      {myEvents.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Kegiatan yang Anda tanggung jawabi</h2>
          {myEvents.map((e) => {
            const startTime = dateToTime(e.startTime!);
            const endTime = dateToTime(e.endTime!);
            const session = myEventSessions.find((s) => s.eventId === e.id);
            const open = session && isSessionOpen(session, now.now);
            const window = sessionWindow(
              { day: now.weekday, startMinutes: hhmmToMinutes(startTime), endMinutes: hhmmToMinutes(endTime) },
              now,
              config.openSessionEarlyMinutes,
            );
            return (
              <Card key={e.id} className={open ? "ring-2 ring-primary/40" : undefined}>
                <CardHeader className="grid-cols-[auto_1fr] gap-x-3">
                  <div className="row-span-2 flex w-14 flex-col items-center justify-center rounded-lg bg-muted py-1.5 text-sm leading-tight tabular-nums">
                    <span className="font-semibold">{startTime}</span>
                    <span className="text-muted-foreground">{endTime}</span>
                  </div>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    {e.name}
                    {open && <LiveBadge label="Sesi aktif" />}
                    {session && !open && <Badge variant="secondary">Sesi selesai</Badge>}
                  </CardTitle>
                  <CardDescription>
                    Peserta: {classLabel(e.classes.length ? e.classes.map((c) => c.class) : null)}
                    {e.latitude != null && " · lokasi kegiatan sendiri"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {open ? (
                    <Link href={`/guru/sesi/${session.id}`} className={buttonVariants()}>
                      <QrCode aria-hidden />
                      Tampilkan QR dan daftar hadir
                    </Link>
                  ) : window.ok ? (
                    <ConfirmActionButton action={openEventSession.bind(null, e.id)} label={session ? "Buka sesi lagi" : "Buka sesi kegiatan"} variant="default" />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {window.reason === "TOO_EARLY"
                        ? `Sesi bisa dibuka mulai pukul ${String(Math.floor(window.opensAtMinutes! / 60)).padStart(2, "0")}:${String(window.opensAtMinutes! % 60).padStart(2, "0")}.`
                        : "Jam kegiatan sudah selesai."}
                    </p>
                  )}
                  {session && !open && (
                    <Link href={`/guru/sesi/${session.id}`} className={buttonVariants({ variant: "outline" })}>
                      Lihat daftar hadir
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Jadwal hari ini</h2>
        {!semester ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada semester yang diatur. Hubungi Admin TU.
          </p>
        ) : !inSemester ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground" data-testid="outside-semester">
            {now.date > semester.endDate.toISOString().slice(0, 10)
              ? `${semesterLabel(semester)} sudah berakhir pada ${formatDay(semester.endDate)}. Sesi pelajaran bisa dibuka lagi setelah semester berikutnya dimulai.`
              : `${semesterLabel(semester)} dimulai pada ${formatDay(semester.startDate)}.`}
          </p>
        ) : (
          today.length === 0 && (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Tidak ada jadwal mengajar hari ini.</p>
          )
        )}
        {today.map((s) => {
          const startTime = dateToTime(s.startTime);
          const endTime = dateToTime(s.endTime);
          const session = s.sessions[0];
          const open = session && isSessionOpen(session, now.now);
          const window = sessionWindow(
            { day: s.day, startMinutes: hhmmToMinutes(startTime), endMinutes: hhmmToMinutes(endTime) },
            now,
            config.openSessionEarlyMinutes,
          );
          const holiday = holidayFor(events, s.classId);
          return (
            <Card key={s.id} className={open ? "ring-2 ring-primary/40" : undefined}>
              <CardHeader className="grid-cols-[auto_1fr] gap-x-3">
                <div className="row-span-2 flex w-14 flex-col items-center justify-center rounded-lg bg-muted py-1.5 text-sm leading-tight tabular-nums">
                  <span className="font-semibold">{startTime}</span>
                  <span className="text-muted-foreground">{endTime}</span>
                </div>
                <CardTitle className="flex flex-wrap items-center gap-2">
                  {s.subject.name} · {s.class.name}
                  {open && <LiveBadge label="Sesi aktif" />}
                  {session && !open && <Badge variant="secondary">Sesi selesai</Badge>}
                </CardTitle>
                <CardDescription>{hhmmToMinutes(endTime) - hhmmToMinutes(startTime)} menit pelajaran</CardDescription>
              </CardHeader>
              {session && statsBySession.get(session.id) && (
                <CardContent className="text-sm" data-testid="session-stats">
                  {(() => {
                    const st = statsBySession.get(session.id)!;
                    const present = st.hadir + st.terlambat;
                    return (
                      <div className="flex flex-col gap-2 rounded-lg bg-muted/60 p-3">
                        <div>
                          <span className="font-semibold tabular-nums">
                            {present}/{st.totalStudents} hadir
                          </span>
                          {st.terlambat > 0 && <span className="text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning">{` (${st.terlambat} terlambat)`}</span>}
                          <span className="ml-2 text-muted-foreground">
                            · {st.sudahSelesai}/{present} absen selesai
                          </span>
                          {st.tidakSelesai > 0 && <span className="ml-2 font-medium text-destructive">{st.tidakSelesai} tidak absen selesai</span>}
                        </div>
                        <LeaveNote session={st} className="text-sm" />
                        {/* PU-07: guru mapel melihat izin, tetapi konfirmasinya tugas wali kelas. */}
                        {!homeroomIds.includes(s.classId) && st.izin + st.menungguIzin > 0 && (
                          <p className="text-sm text-muted-foreground" data-testid="homeroom-note">
                            Izin/sakit kelas {s.class.name} dikonfirmasi oleh wali kelas
                            {homeroomName.has(s.classId) ? `, ${homeroomName.get(s.classId)}` : " (belum diatur Admin TU)"}.
                          </p>
                        )}
                        <ProgressBar value={st.totalStudents ? Math.round((present / st.totalStudents) * 100) : 0} className="bg-background" />
                      </div>
                    );
                  })()}
                </CardContent>
              )}
              <CardContent className="flex flex-wrap gap-2">
                {open ? (
                  <Link href={`/guru/sesi/${session.id}`} className={buttonVariants()}>
                    <QrCode aria-hidden />
                    Tampilkan QR dan daftar hadir
                  </Link>
                ) : holiday ? (
                  <p className="text-sm text-muted-foreground">Libur: {holiday.name}. Sesi pelajaran tidak dibuka.</p>
                ) : window.ok ? (
                  <ConfirmActionButton action={openSession.bind(null, s.id)} label={session ? "Buka sesi lagi" : "Buka sesi absensi"} variant="default" />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {window.reason === "TOO_EARLY"
                      ? `Sesi bisa dibuka mulai pukul ${String(Math.floor(window.opensAtMinutes! / 60)).padStart(2, "0")}:${String(window.opensAtMinutes! % 60).padStart(2, "0")}.`
                      : "Jam pelajaran sudah selesai."}
                  </p>
                )}
                {session && !open && (
                  <Link href={`/guru/sesi/${session.id}`} className={buttonVariants({ variant: "outline" })}>
                    Lihat daftar hadir
                  </Link>
                )}
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">
          Jadwal mengajar minggu ini
          {semester && <span className="font-normal text-muted-foreground"> · {semesterLabel(semester)}</span>}
        </h2>
        {schedules.length === 0 && <p className="text-sm text-muted-foreground">Belum ada jadwal. Hubungi Admin TU.</p>}
        <ul className="surface divide-y text-sm">
          {schedules.map((s) => (
            <li
              key={s.id}
              className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 ${s.day === now.weekday ? "bg-accent/40" : ""}`}
            >
              <span className="tabular-nums">
                <span className="inline-block w-16 font-semibold">{DAY_LABELS[s.day]}</span> {dateToTime(s.startTime)}-{dateToTime(s.endTime)}
              </span>
              <span className="text-muted-foreground">
                {s.subject.name} · {s.class.name}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
