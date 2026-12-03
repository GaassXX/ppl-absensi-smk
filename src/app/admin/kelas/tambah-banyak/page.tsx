import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { getAcademicYearOptions, getCurrentAcademicYear, getMajors } from "@/lib/queries/academic";
import { createClassesBulk } from "../actions";
import { BulkClassForm } from "./bulk-form";

export default async function BulkClassesPage({ searchParams }: PageProps<"/admin/kelas/tambah-banyak">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [years, majors, current, classes] = await Promise.all([
    getAcademicYearOptions(),
    getMajors(),
    getCurrentAcademicYear(),
    prisma.schoolClass.findMany({ select: { name: true, academicYearId: true } }),
  ]);
  // Tanpa tahun ajaran atau jurusan, halaman Tambah Kelas sudah menjelaskan langkah sebelumnya.
  if (years.length === 0 || majors.length === 0) redirect("/admin/kelas/baru");
  const yearId = years.find((y) => String(y.value) === sp.tahun)?.value ?? current?.id ?? years[0].value;

  const existingByYear: Record<number, string[]> = {};
  for (const c of classes) (existingByYear[c.academicYearId] ??= []).push(c.name);

  return (
    <>
      <BackLink href={`/admin/kelas?tahun=${yearId}`} label="Kelas" />
      <PageHeader title="Tambah Beberapa Kelas" description="Buat semua rombel satu tingkat dan satu jurusan sekaligus. Kelas yang sudah ada dilewati." />
      <BulkClassForm action={createClassesBulk} yearId={yearId} years={years} majors={majors} existingByYear={existingByYear} />
    </>
  );
}
