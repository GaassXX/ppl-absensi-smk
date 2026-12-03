import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/data-list";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { selectClassName } from "@/lib/styles";
import { getClasses } from "@/lib/queries/academic";
import { getAttentionSettings } from "@/lib/settings";
import { addDays, getAttentionList } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";
import { formatLeaveRange } from "@/components/attendance/leave-badge";

/** MD-08: siswa yang alpa atau terlambat melebihi batas dalam periode yang diatur Admin TU. */
export default async function AttentionPage({ searchParams }: PageProps<"/bk">) {
  const user = await requireRole("COUNSELOR");
  const sp = await searchParams;
  const [settings, classes] = await Promise.all([getAttentionSettings(), getClasses()]);
  const selected = typeof sp.kelas === "string" ? classes.find((c) => c.name === sp.kelas) : undefined;
  const className = selected?.name ?? "";
  const to = schoolNow().date;
  const from = addDays(to, -(settings.periodDays - 1));

  const rows = await getAttentionList(selected ? [selected.id] : null, from, to, settings);
  const openNotes = await prisma.counselingNote.groupBy({
    by: ["studentId"],
    where: { studentId: { in: rows.map((r) => r.id) }, status: "DIPROSES" },
    _count: { _all: true },
  });
  const openByStudent = new Map(openNotes.map((n) => [n.studentId, n._count._all]));
  const period = `dari=${from}&sampai=${to}`;

  return (
    <>
      <PageHeader
        title={`Halo, ${user.name}`}
        description={`Siswa perlu perhatian: alpa ≥ ${settings.alpaMin} kali atau terlambat ≥ ${settings.lateMin} kali dalam ${settings.periodDays} hari terakhir (${formatLeaveRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`))}). Batas diatur oleh Admin TU.`}
      />
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <select name="kelas" defaultValue={className} aria-label="Filter kelas" className={`${selectClassName} w-auto`}>
          <option value="">Kelas: semua</option>
          {classes.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Terapkan
        </button>
      </form>
      <p className="mb-3 text-sm text-muted-foreground" data-testid="attention-meta">
        {rows.length} siswa perlu perhatian
      </p>
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Siswa</TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead className="text-right">Alpa</TableHead>
              <TableHead className="text-right">Terlambat</TableHead>
              <TableHead className="text-right">Izin/Sakit</TableHead>
              <TableHead className="text-right">Kehadiran</TableHead>
              <TableHead>Tindak lanjut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && <EmptyRow colSpan={7}>Tidak ada siswa yang melewati batas pada periode ini.</EmptyRow>}
            {rows.map((r) => (
              <TableRow key={`${r.id}-${r.classId}`}>
                <TableCell>
                  <Link href={`/bk/siswa/${r.id}?${period}`} className="font-medium underline-offset-4 hover:underline">
                    {r.name}
                  </Link>
                  <span className="block text-sm text-muted-foreground">NIS {r.nis}</span>
                </TableCell>
                <TableCell>{r.className}</TableCell>
                <TableCell className={`text-right tabular-nums ${r.reasons.includes("ALPA") ? "font-semibold text-destructive" : ""}`}>{r.counts.ALPA}</TableCell>
                <TableCell
                  className={`text-right tabular-nums ${r.reasons.includes("TERLAMBAT") ? "font-semibold text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning" : ""}`}
                >
                  {r.counts.TERLAMBAT}
                </TableCell>
                <TableCell className="text-right tabular-nums">{r.counts.IZIN + r.counts.SAKIT}</TableCell>
                <TableCell className="text-right tabular-nums">{r.counts.percent === null ? "-" : `${r.counts.percent}%`}</TableCell>
                <TableCell>
                  {openByStudent.get(r.id) ? (
                    <Badge variant="warning">{openByStudent.get(r.id)} dalam proses</Badge>
                  ) : (
                    <span className="text-sm text-muted-foreground">Belum ada</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
