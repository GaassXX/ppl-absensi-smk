import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { AccountStatusCard } from "@/components/account-status-card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { updateCounselor } from "../actions";
import { CounselorForm } from "../counselor-form";

export default async function EditCounselorPage({ params }: PageProps<"/admin/bk/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const counselor = await prisma.counselor.findUnique({
    where: { id },
    select: { nip: true, name: true, user: { select: { id: true, username: true, isActive: true } } },
  });
  if (!counselor) notFound();

  return (
    <>
      <BackLink href="/admin/bk" label="Konselor BK" />
      <PageHeader title={counselor.name} description={`NIP ${counselor.nip} · Guru BK`} />
      <div className="flex flex-col gap-6">
        <CounselorForm action={updateCounselor.bind(null, id)} counselor={{ nip: counselor.nip, name: counselor.name, username: counselor.user.username }} />
        <AccountStatusCard userId={counselor.user.id} username={counselor.user.username} isActive={counselor.user.isActive} />
      </div>
    </>
  );
}
