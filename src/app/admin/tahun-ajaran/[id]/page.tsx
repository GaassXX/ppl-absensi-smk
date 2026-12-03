import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { isoDate, startYearOf } from "@/lib/academic";
import { deleteAcademicYear, updateAcademicYear } from "../actions";
import { AcademicYearForm } from "../year-form";

export default async function EditAcademicYearPage({ params }: PageProps<"/admin/tahun-ajaran/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const year = await prisma.academicYear.findUnique({
    where: { id },
    include: { semesters: { orderBy: { number: "asc" } }, _count: { select: { classes: true } } },
  });
  const startYear = year && startYearOf(year.name);
  if (!year || !startYear) notFound();
  const schedules = await prisma.schedule.count({ where: { semester: { academicYearId: id } } });
  const sem = (n: number) => year.semesters.find((s) => s.number === n);
  const s1 = sem(1);
  const s2 = sem(2);

  return (
    <>
      <BackLink href="/admin/tahun-ajaran" label="Tahun ajaran" />
      <PageHeader title={`Tahun Ajaran ${year.name}`} description={`${year._count.classes} kelas · ${schedules} jadwal`} />
      <div className="flex flex-col gap-6">
        <AcademicYearForm
          action={updateAcademicYear.bind(null, id)}
          startYear={startYear}
          dates={{
            startDate: isoDate(year.startDate),
            endDate: isoDate(year.endDate),
            sem1Start: s1 ? isoDate(s1.startDate) : "",
            sem1End: s1 ? isoDate(s1.endDate) : "",
            sem2Start: s2 ? isoDate(s2.startDate) : "",
            sem2End: s2 ? isoDate(s2.endDate) : "",
          }}
        />
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle className="text-base">Hapus tahun ajaran</CardTitle>
            <CardDescription>
              {year._count.classes > 0 || schedules > 0
                ? "Tahun ajaran yang sudah punya kelas atau jadwal tidak bisa dihapus, supaya riwayat kehadiran tetap utuh."
                : "Tahun ajaran ini belum punya kelas dan jadwal, jadi boleh dihapus."}
            </CardDescription>
          </CardHeader>
          {year._count.classes === 0 && schedules === 0 && (
            <CardContent>
              <ConfirmActionButton
                action={deleteAcademicYear.bind(null, id)}
                label="Hapus tahun ajaran"
                confirmLabel={`Hapus tahun ajaran ${year.name} beserta kedua semesternya?`}
                variant="destructive"
              />
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
}
