import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { startYearOf } from "@/lib/academic";
import { schoolNow } from "@/lib/attendance/server";
import { createAcademicYear } from "../actions";
import { AcademicYearForm } from "../year-form";

export default async function NewAcademicYearPage() {
  await requireRole("ADMIN");
  const existing = (await prisma.academicYear.findMany({ select: { name: true } }))
    .map((y) => startYearOf(y.name))
    .filter((y): y is number => y !== null);

  // Tahun ajaran berjalan menurut kalender: mulai Juli.
  const today = schoolNow().date;
  const thisSchoolYear = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) >= 7 ? 0 : 1);
  // Usulan: tahun setelah yang terakhir tersimpan, atau tahun ajaran berjalan jika belum ada.
  const suggested = existing.length ? Math.max(Math.max(...existing) + 1, thisSchoolYear) : thisSchoolYear;
  const options: number[] = [];
  for (let y = thisSchoolYear - 1; y <= suggested + 2; y++) if (!existing.includes(y)) options.push(y);

  return (
    <>
      <BackLink href="/admin/tahun-ajaran" label="Tahun ajaran" />
      <PageHeader title="Tambah Tahun Ajaran" description="Pilih tahun mulai. Nama dan tanggal terisi otomatis, lalu sesuaikan dengan kalender pendidikan." />
      <AcademicYearForm action={createAcademicYear} startYear={suggested} startYearOptions={options} />
    </>
  );
}
