import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { GRADES, classNameFor } from "@/lib/academic";
import { getCurrentAcademicYear } from "@/lib/queries/academic";
import { createClass } from "../actions";
import { ClassForm } from "../class-form";
import { getClassFormData } from "../form-data";

export default async function NewClassPage({ searchParams }: PageProps<"/admin/kelas/baru">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [data, current] = await Promise.all([getClassFormData(), getCurrentAcademicYear()]);
  // Nilai awal: tahun ajaran dari daftar yang sedang dibuka, atau tahun ajaran berjalan.
  const requested = data.years.find((y) => String(y.value) === sp.tahun);
  const yearId = requested?.value ?? current?.id ?? data.years[0]?.value;
  // Isian awal dari tautan lain (Kenaikan kelas): ?tingkat=12&jurusan=3&rombel=2&kembali=<id kelas asal>.
  const num = (v: unknown) => (typeof v === "string" && /^\d{1,3}$/.test(v) ? Number(v) : null);
  const grade = GRADES.find((g) => g === num(sp.tingkat)) ?? null;
  const major = data.majors.find((m) => m.id === num(sp.jurusan)) ?? (data.majors.length === 1 ? data.majors[0] : undefined);
  const section = num(sp.rombel) || 1;
  const returnTo = num(sp.kembali) ? `kenaikan:${num(sp.kembali)}` : undefined;

  if (!yearId || data.majors.length === 0) {
    return (
      <>
        <BackLink href="/admin/kelas" label="Kelas" />
        <PageHeader title="Tambah Kelas" />
        <p className="surface p-5 text-base">
          {!yearId ? (
            <>
              Belum ada tahun ajaran.{" "}
              <Link href="/admin/tahun-ajaran/baru" className="font-medium text-primary underline underline-offset-4">
                Tambah tahun ajaran
              </Link>{" "}
              lebih dulu.
            </>
          ) : (
            <>
              Belum ada jurusan.{" "}
              <Link href="/admin/kelas/jurusan" className="font-medium text-primary underline underline-offset-4">
                Tambah jurusan
              </Link>{" "}
              lebih dulu, misalnya RPL atau TKJ.
            </>
          )}
        </p>
      </>
    );
  }

  return (
    <>
      <BackLink href={`/admin/kelas?tahun=${yearId}`} label="Kelas" />
      <PageHeader
        title="Tambah Kelas"
        description={
          <>
            Untuk beberapa rombel sekaligus, pakai{" "}
            <Link href={`/admin/kelas/tambah-banyak?tahun=${yearId}`} className="font-medium text-primary underline underline-offset-4">
              Tambah beberapa kelas
            </Link>
            .
          </>
        }
      />
      <ClassForm
        action={createClass}
        initial={{
          academicYearId: yearId,
          grade,
          majorId: major?.id ?? null,
          section,
          name: grade && major ? classNameFor(grade, major.code, section) : "",
          homeroomTeacherId: null,
        }}
        returnTo={returnTo}
        {...data}
      />
    </>
  );
}
