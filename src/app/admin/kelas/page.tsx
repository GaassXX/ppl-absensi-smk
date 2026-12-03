import Link from "next/link";
import { ArrowUpRight, Layers, Plus, Tags } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { selectClassName } from "@/lib/styles";
import { GRADES, compareClasses, enrolledOn, formatDay, gradeLabel, yearRefDate } from "@/lib/academic";
import { getAcademicYears, getCurrentAcademicYear, getMajors } from "@/lib/queries/academic";
import { getTeacherOptions } from "@/lib/queries/master-data";
import { schoolNow } from "@/lib/attendance/server";
import { copyClassesFromYear, setHomeroom } from "./actions";
import { HomeroomForm } from "./homeroom-form";

/** I4-03: kelas per tahun ajaran, dikelompokkan per tingkat, beserta wali kelasnya. */
export default async function ClassesPage({ searchParams }: PageProps<"/admin/kelas">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [years, current, majors] = await Promise.all([getAcademicYears(), getCurrentAcademicYear(), getMajors()]);
  const year = years.find((y) => String(y.id) === sp.tahun) ?? current ?? years[0];

  if (!year) {
    return (
      <>
        <PageHeader title="Kelas" />
        <p className="surface p-5 text-base">
          Belum ada tahun ajaran. Kelas disusun per tahun ajaran, jadi{" "}
          <Link href="/admin/tahun-ajaran/baru" className="font-medium text-primary underline underline-offset-4">
            tambahkan tahun ajaran
          </Link>{" "}
          lebih dulu.
        </p>
      </>
    );
  }

  // Jumlah siswa dihitung pada hari ini, atau pada awal/akhir tahun ajaran jika tahun itu belum/sudah lewat.
  const today = schoolNow().date;
  const countDate = yearRefDate(year, today);
  const [classes, counts, teachers] = await Promise.all([
    prisma.schoolClass.findMany({
      where: { academicYearId: year.id },
      include: {
        major: { select: { code: true, name: true } },
        homeroomTeacher: { select: { id: true, name: true, user: { select: { isActive: true } } } },
        _count: { select: { schedules: true } },
      },
    }),
    prisma.classEnrollment.groupBy({ by: ["classId"], where: { class: { academicYearId: year.id }, ...enrolledOn(countDate) }, _count: { _all: true } }),
    getTeacherOptions(),
  ]);
  classes.sort(compareClasses);
  const studentCount = new Map(counts.map((c) => [c.classId, c._count._all]));
  const isCurrent = year.id === current?.id;
  const totalStudents = classes.reduce((sum, c) => sum + (studentCount.get(c.id) ?? 0), 0);
  const withoutHomeroom = classes.filter((c) => !c.homeroomTeacher).length;

  // Sumber salinan saat tahun ajaran ini belum punya kelas: tahun ajaran sebelumnya yang punya kelas.
  let copySource: { id: number; name: string; count: number } | null = null;
  if (classes.length === 0) {
    const counted = await prisma.academicYear.findMany({
      where: { id: { not: year.id }, startDate: { lt: year.startDate }, classes: { some: {} } },
      orderBy: { startDate: "desc" },
      take: 1,
      select: { id: true, name: true, _count: { select: { classes: true } } },
    });
    if (counted[0]) copySource = { id: counted[0].id, name: counted[0].name, count: counted[0]._count.classes };
  }

  return (
    <>
      <PageHeader
        title="Kelas"
        description={
          <>
            Tahun ajaran <strong>{year.name}</strong>
            {isCurrent ? " (berjalan)" : ""} · {classes.length} kelas · {totalStudents} siswa
            {countDate !== today && ` per ${formatDay(countDate)}`}
          </>
        }
        action={<AddButton href={`/admin/kelas/baru?tahun=${year.id}`} label="Tambah kelas" />}
      />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        {years.length > 1 && (
          <form method="get" className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Tahun ajaran
              <select name="tahun" defaultValue={year.id} className={`${selectClassName} w-auto min-w-40`}>
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                    {y.id === current?.id ? " (berjalan)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={buttonVariants({ variant: "outline" })}>
              Tampilkan
            </button>
          </form>
        )}
        <div className="flex flex-wrap gap-2 md:ml-auto">
          <Link href={`/admin/kelas/tambah-banyak?tahun=${year.id}`} className={buttonVariants({ variant: "outline" })}>
            <Layers aria-hidden />
            Tambah beberapa kelas
          </Link>
          <Link href="/admin/kelas/kenaikan" className={buttonVariants({ variant: "outline" })}>
            <ArrowUpRight aria-hidden />
            Kenaikan kelas
          </Link>
          <Link href="/admin/kelas/jurusan" className={buttonVariants({ variant: "outline" })}>
            <Tags aria-hidden />
            Jurusan ({majors.length})
          </Link>
        </div>
      </div>

      {withoutHomeroom > 0 && classes.length > 0 && (
        <p className="mb-4 rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm" role="status">
          <strong>{withoutHomeroom} kelas</strong> belum punya wali kelas. Izin/sakit siswa kelas itu dikonfirmasi oleh Admin TU sampai wali kelas
          diatur.
        </p>
      )}

      {classes.length === 0 ? (
        <section className="surface flex flex-col items-start gap-4 p-6" data-testid="classes-empty">
          <div>
            <h2 className="text-lg font-semibold">Belum ada kelas untuk tahun ajaran {year.name}</h2>
            <p className="text-muted-foreground">
              {majors.length === 0 ? "Tambahkan jurusan lebih dulu, lalu buat kelasnya." : "Buat semua rombel satu tingkat sekaligus, atau satu per satu."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {majors.length === 0 ? (
              <Link href="/admin/kelas/jurusan" className={buttonVariants()}>
                <Plus aria-hidden />
                Tambah jurusan
              </Link>
            ) : (
              <>
                <Link href={`/admin/kelas/tambah-banyak?tahun=${year.id}`} className={buttonVariants()}>
                  <Layers aria-hidden />
                  Tambah beberapa kelas
                </Link>
                <Link href={`/admin/kelas/baru?tahun=${year.id}`} className={buttonVariants({ variant: "outline" })}>
                  <Plus aria-hidden />
                  Tambah satu kelas
                </Link>
              </>
            )}
          </div>
          {copySource && (
            <div className="flex flex-col gap-2 border-t pt-4">
              <p>
                Atau salin daftar kelas dari tahun ajaran <strong>{copySource.name}</strong> ({copySource.count} kelas). Siswa dan wali kelas tidak ikut
                disalin.
              </p>
              <ConfirmActionButton
                action={copyClassesFromYear.bind(null, year.id, copySource.id, undefined)}
                label={`Salin ${copySource.count} kelas dari ${copySource.name}`}
                confirmLabel={`Buat ${copySource.count} kelas di ${year.name} dengan nama yang sama seperti ${copySource.name}?`}
                variant="outline"
              />
            </div>
          )}
        </section>
      ) : (
        <div className="flex flex-col gap-8">
          {GRADES.filter((g) => classes.some((c) => c.grade === g)).map((grade) => {
            const list = classes.filter((c) => c.grade === grade);
            const students = list.reduce((sum, c) => sum + (studentCount.get(c.id) ?? 0), 0);
            return (
              <section key={grade} className="flex flex-col gap-3" aria-labelledby={`grade-${grade}`}>
                <h2 id={`grade-${grade}`} className="text-lg font-semibold">
                  Kelas {gradeLabel(grade)}{" "}
                  <span className="text-base font-normal text-muted-foreground">
                    · {list.length} kelas · {students} siswa
                  </span>
                </h2>
                <div className="surface overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Kelas</TableHead>
                        <TableHead>Jurusan</TableHead>
                        <TableHead className="text-right">Siswa</TableHead>
                        <TableHead>Wali kelas</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {list.map((c) => {
                        const count = studentCount.get(c.id) ?? 0;
                        return (
                          <TableRow key={c.id}>
                            <TableCell>
                              <span className="text-base font-semibold">{c.name}</span>
                              <span className="block text-sm text-muted-foreground">{c._count.schedules} jadwal</span>
                            </TableCell>
                            <TableCell>{c.major.code}</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {isCurrent && count > 0 ? (
                                <Link href={`/admin/siswa?kelas=${encodeURIComponent(c.name)}`} className="underline underline-offset-4 hover:text-primary">
                                  {count}
                                </Link>
                              ) : (
                                count
                              )}
                            </TableCell>
                            <TableCell>
                              <HomeroomForm
                                action={setHomeroom.bind(null, c.id)}
                                className={c.name}
                                teacherId={c.homeroomTeacher?.id ?? null}
                                options={teachers}
                              />
                              {c.homeroomTeacher && !c.homeroomTeacher.user.isActive && (
                                <Badge variant="destructive" className="mt-1">
                                  {c.homeroomTeacher.name} nonaktif, pilih wali kelas baru
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <EditLink href={`/admin/kelas/${c.id}`} />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
