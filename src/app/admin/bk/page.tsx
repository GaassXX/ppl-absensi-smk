import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink, EmptyRow, StatusBadge } from "@/components/data-list";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export default async function CounselorsPage() {
  await requireRole("ADMIN");
  const counselors = await prisma.counselor.findMany({
    orderBy: { name: "asc" },
    select: { id: true, nip: true, name: true, user: { select: { username: true, isActive: true } }, _count: { select: { notes: true } } },
  });

  return (
    <>
      <PageHeader
        title="Konselor BK"
        description="Akun Guru BK untuk memantau siswa yang sering alpa atau terlambat. Guru BK bisa melihat kehadiran semua kelas tetapi tidak bisa mengubah data absensi."
        action={<AddButton href="/admin/bk/baru" label="Tambah Guru BK" />}
      />
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NIP</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Catatan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {counselors.length === 0 && <EmptyRow colSpan={6}>Belum ada akun Guru BK.</EmptyRow>}
            {counselors.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-mono">{c.nip}</TableCell>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{c.user.username}</TableCell>
                <TableCell className="tabular-nums">{c._count.notes}</TableCell>
                <TableCell>
                  <StatusBadge active={c.user.isActive} />
                </TableCell>
                <TableCell className="text-right">
                  <EditLink href={`/admin/bk/${c.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
