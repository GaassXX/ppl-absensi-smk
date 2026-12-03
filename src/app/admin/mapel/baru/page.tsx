import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { createSubject } from "../actions";
import { SubjectForm } from "../subject-form";

export default async function NewSubjectPage() {
  await requireRole("ADMIN");
  return (
    <>
      <BackLink href="/admin/mapel" label="Mata pelajaran" />
      <PageHeader title="Tambah Mapel" />
      <SubjectForm action={createSubject} />
    </>
  );
}
