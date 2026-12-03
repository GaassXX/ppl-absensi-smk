import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { getLessonSettings } from "@/lib/settings";
import { createSchedule } from "../actions";
import { getScheduleFormData } from "../form-data";
import { ScheduleForm } from "../schedule-form";

export default async function NewSchedulePage({ searchParams }: PageProps<"/admin/jadwal/baru">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [data, lesson] = await Promise.all([getScheduleFormData(), getLessonSettings()]);
  // Nilai awal dari daftar yang sedang dibuka: semesternya, dan kelasnya jika difilter.
  const semester = data.semesters.find((s) => String(s.value) === sp.semester) ?? data.semesters.find((s) => s.value === data.currentSemesterId);
  const classId = semester
    ? data.classesByYear[semester.yearId]?.flatMap((g) => g.options).find((c) => String(c.value) === sp.kelas)?.value
    : undefined;

  if (!semester || data.subjects.length === 0) {
    return (
      <>
        <BackLink href="/admin/jadwal" label="Jadwal pelajaran" />
        <PageHeader title="Tambah Jadwal" />
        <p className="surface p-5 text-base">
          {!semester ? (
            <>
              Belum ada semester.{" "}
              <Link href="/admin/tahun-ajaran/baru" className="font-medium text-primary underline underline-offset-4">
                Tambah tahun ajaran
              </Link>{" "}
              lebih dulu.
            </>
          ) : (
            <>
              Belum ada mata pelajaran aktif.{" "}
              <Link href="/admin/mapel/baru" className="font-medium text-primary underline underline-offset-4">
                Tambah mapel
              </Link>{" "}
              lebih dulu.
            </>
          )}
        </p>
      </>
    );
  }

  return (
    <>
      <BackLink href={`/admin/jadwal?semester=${semester.value}`} label="Jadwal pelajaran" />
      <PageHeader title="Tambah Jadwal" />
      <ScheduleForm
        action={createSchedule}
        initial={{ semesterId: semester.value, classId }}
        semesters={data.semesters}
        classesByYear={data.classesByYear}
        subjects={data.subjects}
        teachers={data.teachers}
        lessonMinutes={lesson.lessonMinutes}
      />
    </>
  );
}
