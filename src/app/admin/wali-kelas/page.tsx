import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/data-list";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { getClassNames, getTeacherOptions } from "@/lib/queries/master-data";
import { setHomeroom } from "./actions";
import { HomeroomForm } from "./homeroom-form";

/** MD-03: daftar kelas dan wali kelasnya. */
export default async function HomeroomsPage() {
  await requireRole("ADMIN");
  const [classNames, teacherOptions, homerooms, studentCounts] = await Promise.all([
    getClassNames(),
    getTeacherOptions(),
    prisma.homeroom.findMany({ include: { teacher: { select: { name: true, user: { select: { isActive: true } } } } } }),
    prisma.student.groupBy({ by: ["className"], where: { user: { isActive: true } }, _count: { _all: true } }),
  ]);
  const byClass = new Map(homerooms.map((h) => [h.className, h]));
  const counts = new Map(studentCounts.map((c) => [c.className, c._count._all]));

  return (
    <>
      <PageHeader
        title="Wali Kelas"
        description="Wali kelas memantau rekap kehadiran kelasnya dan mengonfirmasi izin/sakit siswa di kelas tersebut. Daftar kelas diambil dari data siswa dan jadwal."
      />
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kelas</TableHead>
              <TableHead>Siswa aktif</TableHead>
              <TableHead>Wali kelas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {classNames.length === 0 && <EmptyRow colSpan={3}>Belum ada kelas. Tambahkan siswa atau jadwal lebih dulu.</EmptyRow>}
            {classNames.map((c) => {
              const h = byClass.get(c);
              return (
                <TableRow key={c}>
                  <TableCell className="font-medium">{c}</TableCell>
                  <TableCell className="tabular-nums">{counts.get(c) ?? 0}</TableCell>
                  <TableCell>
                    <HomeroomForm action={setHomeroom.bind(null, c)} className={c} teacherId={h?.teacherId ?? null} options={teacherOptions} />
                    {h && !h.teacher.user.isActive && (
                      <Badge variant="destructive" className="mt-1">
                        {h.teacher.name} nonaktif, pilih wali kelas baru
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
