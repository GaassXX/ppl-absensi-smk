import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { requireRole } from "@/lib/dal";
import { createCounselor } from "../actions";
import { CounselorForm } from "../counselor-form";

export default async function NewCounselorPage() {
  await requireRole("ADMIN");
  return (
    <>
      <BackLink href="/admin/bk" label="Konselor BK" />
      <PageHeader title="Tambah Guru BK" />
      <CounselorForm action={createCounselor} />
    </>
  );
}
