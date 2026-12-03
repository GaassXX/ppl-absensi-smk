import Link from "next/link";
import { Copy } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink, EmptyRow } from "@/components/data-list";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { compareClassNames, formatDayRange, semesterLabel } from "@/lib/academic";
import { getClasses, getCurrentSemester, getSemesters } from "@/lib/queries/academic";
import { getTeacherOptions } from "@/lib/queries/master-data";
import { DAY_LABELS, dateToTime } from "@/lib/schedule-time";
import { selectClassName } from "@/lib/styles";

/** I4-07: jadwal per semester, bisa difilter kelas dan guru. */
export default async function SchedulesPage({ searchParams }: PageProps<"/admin/jadwal">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [semesters, current, teacherOptions] = await Promise.all([getSemesters(), getCurrentSemester(), getTeacherOptions()]);
  const semester = semesters.find((s) => String(s.id) === sp.semester) ?? current;

  if (!semester) {
    return (
      <>
        <PageHeader title="Jadwal Pelajaran" />
        <p className="surface p-5 text-base">
          Jadwal disusun per semester.{" "}
          <Link href="/admin/tahun-ajaran/baru" className="font-medium text-primary underline underline-offset-4">
            Tambahkan tahun ajaran
          </Link>{" "}
          beserta semesternya lebih dulu.
        </p>
      </>
    );
  }

  const classes = await getClasses(semester.academicYearId);
  const selectedClass = typeof sp.kelas === "string" ? classes.find((c) => c.name === sp.kelas) : undefined;
  const teacherFilter = typeof sp.guru === "string" && /^\d+$/.test(sp.guru) ? Number(sp.guru) : undefined;

  const where: Prisma.ScheduleWhereInput = {
    semesterId: semester.id,
    ...(selectedClass && { classId: selectedClass.id }),
    ...(teacherFilter && { teacherId: teacherFilter }),
  };
  const schedules = await prisma.schedule.findMany({
    where,
    orderBy: [{ isActive: "desc" }, { day: "asc" }, { startTime: "asc" }],
    include: { class: { select: { name: true } }, subject: { select: { name: true } }, teacher: { select: { name: true } } },
  });
  schedules.sort(
    (a, b) =>
      Number(b.isActive) - Number(a.isActive) ||
      a.day - b.day ||
      a.startTime.getTime() - b.startTime.getTime() ||
      compareClassNames(a.class.name, b.class.name),
  );
  const filtered = !!selectedClass || !!teacherFilter;
  // Untuk pesan daftar kosong: "Budi Santoso belum punya jadwal di Semester Ganjil 2026/2027."
  const teacherName = teacherOptions.find((t) => t.value === teacherFilter)?.label.replace(/ \(.*\)$/, "");
  const addHref = `/admin/jadwal/baru?semester=${semester.id}${selectedClass ? `&kelas=${selectedClass.id}` : ""}`;
  const isCurrent = semester.id === current?.id;

  return (
    <>
      <PageHeader
        title="Jadwal Pelajaran"
        description={
          <>
            <strong>{semesterLabel(semester)}</strong>
            {isCurrent ? " (berjalan)" : ""} · {formatDayRange(semester.startDate, semester.endDate)}. Guru hanya bisa membuka sesi sesuai jadwal aktif di
            sini.
          </>
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/jadwal/salin?ke=${semester.id}`} className={buttonVariants({ variant: "outline" })}>
              <Copy aria-hidden />
              Salin dari semester lain
            </Link>
            <AddButton href={addHref} label="Tambah jadwal" />
          </div>
        }
      />
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <select name="semester" defaultValue={semester.id} aria-label="Semester" className={`${selectClassName} w-auto`}>
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              {semesterLabel(s)}
              {s.id === current?.id ? " (berjalan)" : ""}
            </option>
          ))}
        </select>
        <select name="kelas" defaultValue={selectedClass?.name ?? ""} aria-label="Filter kelas" className={`${selectClassName} w-auto`}>
          <option value="">Kelas: semua</option>
          {classes.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="guru" defaultValue={teacherFilter ?? ""} aria-label="Filter guru" className={`${selectClassName} w-auto`}>
          <option value="">Guru: semua</option>
          {teacherOptions.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Terapkan
        </button>
      </form>
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hari</TableHead>
              <TableHead>Jam</TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead>Mata pelajaran</TableHead>
              <TableHead>Guru</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {schedules.length === 0 && (
              <EmptyRow colSpan={6}>
                {selectedClass && !teacherFilter ? (
                  <>
                    {selectedClass.name} belum punya jadwal di {semesterLabel(semester)}.{" "}
                    <Link href={addHref} className="font-medium text-primary underline underline-offset-4">
                      Tambah jadwal
                    </Link>
                  </>
                ) : teacherName && !selectedClass ? (
                  `${teacherName} belum punya jadwal di ${semesterLabel(semester)}.`
                ) : filtered ? (
                  "Tidak ada jadwal yang sesuai filter."
                ) : (
                  <>
                    Belum ada jadwal untuk {semesterLabel(semester)}.{" "}
                    <Link href={addHref} className="font-medium text-primary underline underline-offset-4">
                      Tambah jadwal
                    </Link>{" "}
                    atau{" "}
                    <Link href={`/admin/jadwal/salin?ke=${semester.id}`} className="font-medium text-primary underline underline-offset-4">
                      salin dari semester lain
                    </Link>
                    .
                  </>
                )}
              </EmptyRow>
            )}
            {schedules.map((s) => (
              <TableRow key={s.id} className={s.isActive ? undefined : "text-muted-foreground"}>
                <TableCell>{DAY_LABELS[s.day]}</TableCell>
                <TableCell className="tabular-nums">
                  {dateToTime(s.startTime)}-{dateToTime(s.endTime)}
                </TableCell>
                <TableCell>{s.class.name}</TableCell>
                <TableCell className="font-medium">
                  <span className="flex flex-wrap items-center gap-2">
                    {s.subject.name}
                    {!s.isActive && <Badge variant="outline">Nonaktif</Badge>}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground">{s.teacher.name}</TableCell>
                <TableCell className="text-right">
                  <EditLink href={`/admin/jadwal/${s.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
