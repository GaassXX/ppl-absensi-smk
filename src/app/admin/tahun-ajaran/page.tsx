import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink, EmptyRow } from "@/components/data-list";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { formatDay, pickCurrent, rangeCovers } from "@/lib/academic";
import { schoolNow } from "@/lib/attendance/server";

function Range({ from, to }: { from: Date; to: Date }) {
  return (
    <span className="whitespace-nowrap">
      {formatDay(from)}
      <span className="block text-sm text-muted-foreground">sampai {formatDay(to)}</span>
    </span>
  );
}

/** I4-02: daftar tahun ajaran beserta kedua semesternya. */
export default async function AcademicYearsPage() {
  await requireRole("ADMIN");
  const [years, scheduleCounts] = await Promise.all([
    prisma.academicYear.findMany({
      orderBy: { startDate: "desc" },
      include: { semesters: { orderBy: { number: "asc" } }, _count: { select: { classes: true } } },
    }),
    prisma.schedule.groupBy({ by: ["semesterId"], _count: { _all: true } }),
  ]);
  const schedulesBySemester = new Map(scheduleCounts.map((s) => [s.semesterId, s._count._all]));
  const today = schoolNow().date;
  const current = pickCurrent(years, today);

  return (
    <>
      <PageHeader
        title="Tahun Ajaran"
        description="Semester berjalan ditentukan otomatis dari tanggal hari ini. Jadwal pelajaran disusun per semester, dan kelas per tahun ajaran."
        action={<AddButton href="/admin/tahun-ajaran/baru" label="Tambah tahun ajaran" />}
      />
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tahun ajaran</TableHead>
              {[1, 2].map((n) => (
                <TableHead key={n}>Semester {n === 1 ? "Ganjil" : "Genap"}</TableHead>
              ))}
              <TableHead>Kelas</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {years.length === 0 && (
              <EmptyRow colSpan={5}>
                Belum ada tahun ajaran. Mulai dengan menambahkan tahun ajaran yang sedang berjalan, lalu kelas dan jadwalnya.
              </EmptyRow>
            )}
            {years.map((y) => (
              <TableRow key={y.id} data-testid={`year-${y.name}`}>
                <TableCell>
                  <span className="flex flex-wrap items-center gap-2 text-base font-semibold">
                    {y.name}
                    {current?.id === y.id && <Badge variant="success">Berjalan</Badge>}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {formatDay(y.startDate)} sampai {formatDay(y.endDate)}
                  </span>
                </TableCell>
                {[1, 2].map((n) => {
                  const s = y.semesters.find((x) => x.number === n);
                  if (!s) return <TableCell key={n}>-</TableCell>;
                  const schedules = schedulesBySemester.get(s.id) ?? 0;
                  return (
                    <TableCell key={n}>
                      <Range from={s.startDate} to={s.endDate} />
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                        {rangeCovers(s, today) && <Badge variant="success">Sedang berjalan</Badge>}
                        <Link href={`/admin/jadwal?semester=${s.id}`} className="text-muted-foreground underline underline-offset-4 hover:text-primary">
                          {schedules} jadwal
                        </Link>
                      </span>
                    </TableCell>
                  );
                })}
                <TableCell>
                  {y._count.classes > 0 ? (
                    <Link href={`/admin/kelas?tahun=${y.id}`} className="underline underline-offset-4 hover:text-primary">
                      {y._count.classes} kelas
                    </Link>
                  ) : (
                    <Link href={`/admin/kelas?tahun=${y.id}`} className="font-medium text-primary underline underline-offset-4">
                      Belum ada kelas, tambahkan
                    </Link>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <EditLink href={`/admin/tahun-ajaran/${y.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
