import { PageHeader } from "@/components/page-header";
import { BackLink, EditLink, EmptyRow } from "@/components/data-list";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { createMajor } from "./actions";
import { MajorForm } from "./major-form";

/** I4-03: jurusan jarang berubah, jadi dikelola di bawah menu Kelas. */
export default async function MajorsPage() {
  await requireRole("ADMIN");
  const majors = await prisma.major.findMany({ orderBy: { code: "asc" }, include: { _count: { select: { classes: true } } } });

  return (
    <>
      <BackLink href="/admin/kelas" label="Kelas" />
      <PageHeader title="Jurusan" description="Kompetensi atau konsentrasi keahlian. Kode jurusan dipakai untuk nama kelas." />
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="surface overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead className="text-right">Kelas</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {majors.length === 0 && <EmptyRow colSpan={4}>Belum ada jurusan. Tambahkan lewat form di samping.</EmptyRow>}
              {majors.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold">{m.code}</TableCell>
                  <TableCell>{m.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{m._count.classes}</TableCell>
                  <TableCell className="text-right">
                    <EditLink href={`/admin/kelas/jurusan/${m.id}`} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <section className="flex flex-col gap-3" aria-labelledby="add-major">
          <h2 id="add-major" className="font-semibold">
            Tambah jurusan
          </h2>
          <MajorForm action={createMajor} className="surface flex flex-col gap-5 p-5" />
        </section>
      </div>
    </>
  );
}
