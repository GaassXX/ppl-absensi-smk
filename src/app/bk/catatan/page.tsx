import Link from "next/link";
import type { CounselingStatus } from "@/generated/prisma/enums";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/data-list";
import { COUNSELING_STATUS_LABEL } from "@/components/attendance/counseling-notes";
import { formatLeaveRange } from "@/components/attendance/leave-badge";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { currentClassNames } from "@/lib/queries/academic";

const TABS: { value: CounselingStatus | "SEMUA"; label: string }[] = [
  { value: "DIPROSES", label: "Dalam proses" },
  { value: "SELESAI", label: "Selesai" },
  { value: "SEMUA", label: "Semua" },
];

/** MD-10: semua catatan tindak lanjut BK. */
export default async function CounselingNotesPage({ searchParams }: PageProps<"/bk/catatan">) {
  await requireRole("COUNSELOR");
  const status = (await searchParams).status;
  const current = TABS.find((t) => t.value === status)?.value ?? "DIPROSES";

  const notes = await prisma.counselingNote.findMany({
    where: current === "SEMUA" ? {} : { status: current },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    take: 200,
    include: { student: { select: { id: true, name: true, nis: true } }, counselor: { select: { name: true } } },
  });
  const classNames = await currentClassNames([...new Set(notes.map((n) => n.studentId))]);

  return (
    <>
      <PageHeader title="Catatan BK" description="Catatan tindak lanjut per siswa. Buka siswa untuk menambah catatan atau mengubah status." />
      <nav className="mb-4 flex gap-1" aria-label="Filter status">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/bk/catatan?status=${t.value}`}
            aria-current={t.value === current ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium",
              t.value === current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Siswa</TableHead>
              <TableHead>Catatan</TableHead>
              <TableHead>Guru BK</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notes.length === 0 && <EmptyRow colSpan={5}>Belum ada catatan.</EmptyRow>}
            {notes.map((n) => (
              <TableRow key={n.id}>
                <TableCell className="whitespace-nowrap">{formatLeaveRange(n.date, n.date)}</TableCell>
                <TableCell>
                  <Link href={`/bk/siswa/${n.student.id}`} className="font-medium underline-offset-4 hover:underline">
                    {n.student.name}
                  </Link>
                  <span className="block text-sm text-muted-foreground">
                    NIS {n.student.nis} · {classNames.get(n.studentId) ?? "tidak terdaftar di kelas"}
                  </span>
                </TableCell>
                <TableCell className="max-w-md whitespace-normal">{n.note}</TableCell>
                <TableCell className="text-muted-foreground">{n.counselor.name}</TableCell>
                <TableCell>
                  <Badge variant={n.status === "SELESAI" ? "success" : "warning"}>{COUNSELING_STATUS_LABEL[n.status]}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
