import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { semesterLabel } from "@/lib/academic";
import { getLessonSettings } from "@/lib/settings";
import { DAY_LABELS, dateToTime } from "@/lib/schedule-time";
import { deleteSchedule, setScheduleActive, updateSchedule } from "../actions";
import { getScheduleFormData } from "../form-data";
import { ScheduleForm } from "../schedule-form";

export default async function EditSchedulePage({ params }: PageProps<"/admin/jadwal/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const schedule = await prisma.schedule.findUnique({
    where: { id },
    include: {
      class: { select: { name: true } },
      subject: { select: { name: true } },
      semester: { include: { academicYear: { select: { name: true } } } },
      _count: { select: { sessions: true } },
    },
  });
  if (!schedule) notFound();
  const [data, lesson] = await Promise.all([
    getScheduleFormData({ subjectId: schedule.subjectId, teacherId: schedule.teacherId }),
    getLessonSettings(),
  ]);
  const used = schedule._count.sessions;
  const when = `${DAY_LABELS[schedule.day]} ${dateToTime(schedule.startTime)}-${dateToTime(schedule.endTime)}`;

  return (
    <>
      <BackLink href={`/admin/jadwal?semester=${schedule.semesterId}&kelas=${encodeURIComponent(schedule.class.name)}`} label="Jadwal pelajaran" />
      <PageHeader
        title={`${schedule.subject.name} · ${schedule.class.name}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {semesterLabel(schedule.semester)} · {when} · dipakai {used} sesi
            {!schedule.isActive && <Badge variant="outline">Nonaktif</Badge>}
          </span>
        }
      />
      <div className="flex flex-col gap-6">
        <ScheduleForm
          action={updateSchedule.bind(null, id)}
          isEdit
          initial={{
            semesterId: schedule.semesterId,
            classId: schedule.classId,
            subjectId: schedule.subjectId,
            teacherId: schedule.teacherId,
            day: schedule.day,
            startTime: dateToTime(schedule.startTime),
            endTime: dateToTime(schedule.endTime),
          }}
          locked={
            used > 0
              ? `Semester, kelas, dan mapel terkunci karena jadwal ini sudah dipakai di ${used} sesi absensi. Guru, hari, dan jam tetap bisa diubah. Jika kelas atau mapelnya berubah, nonaktifkan jadwal ini lalu buat jadwal baru.`
              : undefined
          }
          semesters={data.semesters}
          classesByYear={data.classesByYear}
          subjects={data.subjects}
          teachers={data.teachers}
          lessonMinutes={lesson.lessonMinutes}
        />
        <Card className="max-w-xl">
          {schedule.isActive ? (
            <>
              <CardHeader>
                <CardTitle className="text-base">{used > 0 ? "Nonaktifkan jadwal" : "Hapus atau nonaktifkan jadwal"}</CardTitle>
                <CardDescription>
                  Jadwal nonaktif tidak muncul di beranda guru dan siswa, tetapi riwayat sesinya tetap tersimpan.
                  {used > 0 ? " Jadwal yang sudah dipakai sesi tidak bisa dihapus." : " Jadwal ini belum pernah dipakai sesi, jadi juga boleh dihapus."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-4">
                <ConfirmActionButton
                  action={setScheduleActive.bind(null, id, false)}
                  label="Nonaktifkan jadwal"
                  confirmLabel={`Nonaktifkan jadwal ${schedule.subject.name} ${schedule.class.name}, ${when}?`}
                  variant="outline"
                />
                {used === 0 && (
                  <ConfirmActionButton action={deleteSchedule.bind(null, id)} label="Hapus jadwal" confirmLabel="Hapus jadwal ini?" variant="destructive" />
                )}
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="text-base">Jadwal nonaktif</CardTitle>
                <CardDescription>Aktifkan lagi agar jadwal muncul di beranda guru dan siswa. Pengecekan bentrok tetap berlaku.</CardDescription>
              </CardHeader>
              <CardContent>
                <ConfirmActionButton action={setScheduleActive.bind(null, id, true)} label="Aktifkan lagi" variant="default" />
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
