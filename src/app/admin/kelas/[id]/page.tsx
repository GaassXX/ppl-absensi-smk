import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { enrolledOn } from "@/lib/academic";
import { getCurrentAcademicYear } from "@/lib/queries/academic";
import { schoolNow } from "@/lib/attendance/server";
import { deleteClass, updateClass } from "../actions";
import { ClassForm } from "../class-form";
import { getClassFormData } from "../form-data";

export default async function EditClassPage({ params }: PageProps<"/admin/kelas/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const cls = await prisma.schoolClass.findUnique({
    where: { id },
    include: { academicYear: { select: { name: true } }, _count: { select: { enrollments: true, schedules: true, events: true } } },
  });
  if (!cls) notFound();
  const [data, current, studentsNow] = await Promise.all([
    getClassFormData(id),
    getCurrentAcademicYear(),
    prisma.classEnrollment.count({ where: { classId: id, ...enrolledOn(schoolNow().date) } }),
  ]);
  const { enrollments, schedules, events } = cls._count;
  const used = enrollments + schedules + events > 0;
  const isCurrentYear = current?.id === cls.academicYearId;

  return (
    <>
      <BackLink href={`/admin/kelas?tahun=${cls.academicYearId}`} label="Kelas" />
      <PageHeader
        title={`Kelas ${cls.name}`}
        description={
          <>
            Tahun ajaran {cls.academicYear.name} · {studentsNow} siswa saat ini · {schedules} jadwal
            {isCurrentYear && studentsNow > 0 && (
              <>
                {" · "}
                <Link href={`/admin/siswa?kelas=${encodeURIComponent(cls.name)}`} className="font-medium text-primary underline underline-offset-4">
                  Lihat daftar siswa
                </Link>
              </>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <ClassForm
          action={updateClass.bind(null, id)}
          initial={{
            academicYearId: cls.academicYearId,
            grade: cls.grade,
            majorId: cls.majorId,
            section: cls.section,
            name: cls.name,
            homeroomTeacherId: cls.homeroomTeacherId,
          }}
          lockYear={used ? "Tidak bisa diganti karena kelas ini sudah punya siswa, jadwal, atau kegiatan." : undefined}
          isEdit
          {...data}
        />
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle className="text-base">Hapus kelas</CardTitle>
            <CardDescription>
              {used
                ? `Kelas ini sudah punya ${enrollments} riwayat siswa, ${schedules} jadwal, dan ${events} kegiatan kalender, jadi tidak bisa dihapus.`
                : "Kelas ini belum dipakai, jadi boleh dihapus."}
            </CardDescription>
          </CardHeader>
          {!used && (
            <CardContent>
              <ConfirmActionButton
                action={deleteClass.bind(null, id)}
                label="Hapus kelas"
                confirmLabel={`Hapus kelas ${cls.name} (${cls.academicYear.name})?`}
                variant="destructive"
              />
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
}
