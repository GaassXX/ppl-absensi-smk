import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { deleteMajor, updateMajor } from "../actions";
import { MajorForm } from "../major-form";

export default async function EditMajorPage({ params }: PageProps<"/admin/kelas/jurusan/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();
  const major = await prisma.major.findUnique({ where: { id }, include: { _count: { select: { classes: true } } } });
  if (!major) notFound();

  return (
    <>
      <BackLink href="/admin/kelas/jurusan" label="Jurusan" />
      <PageHeader title={`Jurusan ${major.code}`} description={`${major.name} · dipakai ${major._count.classes} kelas`} />
      <div className="flex flex-col gap-6">
        <MajorForm action={updateMajor.bind(null, id)} major={major} />
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle className="text-base">Hapus jurusan</CardTitle>
            <CardDescription>
              {major._count.classes > 0 ? "Jurusan yang sudah dipakai kelas tidak bisa dihapus." : "Jurusan ini belum dipakai kelas, jadi boleh dihapus."}
            </CardDescription>
          </CardHeader>
          {major._count.classes === 0 && (
            <CardContent>
              <ConfirmActionButton action={deleteMajor.bind(null, id)} label="Hapus jurusan" confirmLabel={`Hapus jurusan ${major.code}?`} variant="destructive" />
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
}
