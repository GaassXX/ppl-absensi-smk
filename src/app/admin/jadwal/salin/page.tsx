import { PageHeader } from "@/components/page-header";
import { BackLink, EmptyRow } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { semesterLabel } from "@/lib/academic";
import { getCurrentSemester, getSemesters } from "@/lib/queries/academic";
import { slotLabel } from "@/lib/schedule-plan";
import { selectClassName } from "@/lib/styles";
import { copySchedules } from "../actions";
import { buildCopyPlan } from "../copy-plan";

/** I4-07: salin jadwal dari semester lain, dengan pratinjau sebelum disimpan. */
export default async function CopySchedulesPage({ searchParams }: PageProps<"/admin/jadwal/salin">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const [semesters, current, counts] = await Promise.all([
    getSemesters(),
    getCurrentSemester(),
    prisma.schedule.groupBy({ by: ["semesterId"], where: { isActive: true }, _count: { _all: true } }),
  ]);
  const countOf = new Map(counts.map((c) => [c.semesterId, c._count._all]));
  const target = semesters.find((s) => String(s.id) === sp.ke) ?? current ?? semesters[0];
  // Sumber default: semester terakhir sebelum tujuan yang punya jadwal.
  const source =
    semesters.find((s) => String(s.id) === sp.dari) ??
    semesters.find((s) => s.id !== target?.id && s.startDate < (target?.startDate ?? new Date()) && (countOf.get(s.id) ?? 0) > 0);
  const plan = target && source ? await buildCopyPlan(target.id, source.id) : null;
  const label = (s: (typeof semesters)[number]) => `${semesterLabel(s)} (${countOf.get(s.id) ?? 0} jadwal)`;

  return (
    <>
      <BackLink href={target ? `/admin/jadwal?semester=${target.id}` : "/admin/jadwal"} label="Jadwal pelajaran" />
      <PageHeader
        title="Salin Jadwal dari Semester Lain"
        description="Jadwal aktif di semester sumber disalin ke semester tujuan. Dari tahun ajaran lain, kelas dicocokkan berdasarkan nama. Jadwal yang tidak bisa disalin ditampilkan beserta alasannya."
      />
      <form method="get" className="mb-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Salin dari
          <select name="dari" defaultValue={source?.id ?? ""} className={`${selectClassName} w-auto`}>
            <option value="">Pilih semester sumber</option>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Ke
          <select name="ke" defaultValue={target?.id ?? ""} className={`${selectClassName} w-auto`}>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {label(s)}
                {s.id === current?.id ? " · berjalan" : ""}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Lihat pratinjau
        </button>
      </form>

      {!plan ? (
        <p className="surface p-5 text-base text-muted-foreground">Belum ada semester lain yang punya jadwal untuk disalin.</p>
      ) : "error" in plan ? (
        <p className="surface border-destructive/30 bg-destructive/5 p-5 text-base text-destructive">{plan.error}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <section className="surface flex flex-col gap-3 p-5" data-testid="copy-summary">
            <p className="text-base">
              Dari <strong>{semesterLabel(plan.source)}</strong> ke <strong>{semesterLabel(plan.target)}</strong>:{" "}
              <strong>{plan.result.create.length} jadwal akan disalin</strong>
              {plan.result.skipped.length > 0 && <>, {plan.result.skipped.length} tidak disalin (lihat alasannya di tabel)</>}.
            </p>
            {plan.result.create.length > 0 && (
              <ConfirmActionButton
                action={copySchedules.bind(null, plan.target.id, plan.source.id)}
                label={`Salin ${plan.result.create.length} jadwal`}
                confirmLabel={`Salin ${plan.result.create.length} jadwal ke ${semesterLabel(plan.target)}?`}
                variant="default"
              />
            )}
          </section>
          <div className="surface overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead>Mata pelajaran</TableHead>
                  <TableHead>Guru</TableHead>
                  <TableHead>Hasil</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plan.result.create.length + plan.result.skipped.length === 0 && (
                  <EmptyRow colSpan={5}>Semester sumber tidak punya jadwal aktif.</EmptyRow>
                )}
                {plan.result.skipped.map(({ source: s, reason }) => (
                  <TableRow key={`skip-${s.id}`}>
                    <TableCell className="whitespace-nowrap">{slotLabel(s)}</TableCell>
                    <TableCell>{s.className}</TableCell>
                    <TableCell>{s.subjectName}</TableCell>
                    <TableCell>{s.teacherName}</TableCell>
                    <TableCell className="text-destructive">Tidak disalin: {reason}</TableCell>
                  </TableRow>
                ))}
                {plan.result.create.map((c) => {
                  const s = plan.sources.get(c.sourceId)!;
                  return (
                    <TableRow key={`copy-${c.sourceId}`}>
                      <TableCell className="whitespace-nowrap">{slotLabel(c)}</TableCell>
                      <TableCell>{c.className}</TableCell>
                      <TableCell>{s.subjectName}</TableCell>
                      <TableCell>{s.teacherName}</TableCell>
                      <TableCell>Akan disalin</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </>
  );
}
