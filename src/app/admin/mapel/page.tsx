import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink, EmptyRow } from "@/components/data-list";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { SUBJECT_GROUP_LABEL } from "@/lib/validation/academic";

/** I4-04: mata pelajaran, dikelompokkan Umum dan Kejuruan. */
export default async function SubjectsPage() {
  await requireRole("ADMIN");
  const subjects = await prisma.subject.findMany({
    orderBy: [{ isActive: "desc" }, { group: "asc" }, { name: "asc" }],
    include: { _count: { select: { schedules: true } } },
  });

  return (
    <>
      <PageHeader
        title="Mata Pelajaran"
        description="Mapel dipilih dari daftar ini saat menyusun jadwal. Mapel yang sudah dipakai jadwal hanya bisa dinonaktifkan."
        action={<AddButton href="/admin/mapel/baru" label="Tambah mapel" />}
      />
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Kode</TableHead>
              <TableHead>Kelompok</TableHead>
              <TableHead className="text-right">Jadwal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects.length === 0 && (
              <EmptyRow colSpan={6}>
                Belum ada mapel.{" "}
                <Link href="/admin/mapel/baru" className="font-medium text-primary underline underline-offset-4">
                  Tambah mapel
                </Link>{" "}
                sebelum menyusun jadwal.
              </EmptyRow>
            )}
            {subjects.map((s) => (
              <TableRow key={s.id} className={s.isActive ? undefined : "text-muted-foreground"}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{s.code ?? "-"}</TableCell>
                <TableCell>{SUBJECT_GROUP_LABEL[s.group]}</TableCell>
                <TableCell className="text-right tabular-nums">{s._count.schedules}</TableCell>
                <TableCell>{s.isActive ? <Badge variant="success">Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}</TableCell>
                <TableCell className="text-right">
                  <EditLink href={`/admin/mapel/${s.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
