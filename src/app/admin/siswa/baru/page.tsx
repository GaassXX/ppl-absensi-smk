import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { getParentOptions } from "@/lib/queries/master-data";
import { schoolNow } from "@/lib/attendance/server";
import { createStudent } from "../actions";
import { getClassChoices } from "../form-data";
import { StudentForm } from "../student-form";

export default async function NewStudentPage({ searchParams }: PageProps<"/admin/siswa/baru">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [classGroups, parentOptions] = await Promise.all([getClassChoices(), getParentOptions()]);
  // Kelas awal: kelas dari filter daftar siswa yang sedang dibuka (prinsip UI/UX 4).
  const defaultClass = typeof sp.kelas === "string" ? classGroups.flatMap((g) => g.options).find((c) => c.name === sp.kelas) : undefined;
  const today = schoolNow().date;
  const thisSchoolYear = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) >= 7 ? 0 : 1);

  return (
    <>
      <BackLink href={defaultClass ? `/admin/siswa?kelas=${encodeURIComponent(defaultClass.name)}` : "/admin/siswa"} label="Data siswa" />
      <PageHeader title="Tambah Siswa" description="Akun login siswa dibuat otomatis dengan username = NIS. Untuk satu kelas sekaligus, pakai Impor CSV." />
      <StudentForm
        action={createStudent}
        classGroups={classGroups}
        defaultClassId={defaultClass?.id}
        defaultEntryYear={thisSchoolYear}
        parentOptions={parentOptions}
      />
    </>
  );
}
