import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { deleteSubject, updateSubject } from "../actions";
import { SubjectForm } from "../subject-form";

export default async function EditSubjectPage({ params }: PageProps<"/admin/mapel/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();
  const subject = await prisma.subject.findUnique({ where: { id }, include: { _count: { select: { schedules: true } } } });
  if (!subject) notFound();
  const used = subject._count.schedules > 0;

  return (
    <>
      <BackLink href="/admin/mapel" label="Mata pelajaran" />
      <PageHeader title={subject.name} description={`Dipakai ${subject._count.schedules} jadwal`} />
      <div className="flex flex-col gap-6">
        <SubjectForm action={updateSubject.bind(null, id)} subject={subject} />
        {/* Selalu tampil, agar admin tahu kenapa tombol hapus tidak ada dan apa gantinya. */}
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle className="text-base">Hapus mapel</CardTitle>
            <CardDescription>
              {used
                ? `Mapel ini dipakai ${subject._count.schedules} jadwal, jadi tidak bisa dihapus. Jika tidak diajarkan lagi, hilangkan centang Aktif di atas agar tidak muncul di form jadwal.`
                : "Mapel ini belum dipakai jadwal, jadi boleh dihapus."}
            </CardDescription>
          </CardHeader>
          {!used && (
            <CardContent>
              <ConfirmActionButton action={deleteSubject.bind(null, id)} label="Hapus mapel" confirmLabel={`Hapus mapel ${subject.name}?`} variant="destructive" />
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
}
