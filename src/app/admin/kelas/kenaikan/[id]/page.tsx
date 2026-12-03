import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { classNameFor, compareClasses, formatDay, gradeLabel, isoDate } from "@/lib/academic";
import { canGraduate, proposeRepeat, proposeTarget } from "@/lib/promotion";
import { schoolNow } from "@/lib/attendance/server";
import { promoteClass, undoPromotion } from "../actions";
import { getPromotionStudents, getPromotionYears, outcomeOf, type PromotionOutcome } from "../data";
import { PromotionForm } from "../promotion-form";

const CLASS_SELECT = { id: true, name: true, grade: true, majorId: true, section: true } as const;

const OUTCOME_LABEL: Record<Exclude<PromotionOutcome, "pending">, string> = {
  promoted: "Naik",
  repeated: "Tinggal kelas",
  graduated: "Lulus",
  left: "Keluar",
};

export default async function PromoteClassPage({ params, searchParams }: PageProps<"/admin/kelas/kenaikan/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();
  const source = await prisma.schoolClass.findUnique({
    where: { id },
    select: { ...CLASS_SELECT, major: { select: { code: true } }, academicYear: { select: { id: true, name: true, startDate: true, endDate: true } } },
  });
  if (!source) notFound();
  const sourceYear = source.academicYear;
  const { target } = await getPromotionYears(String(sourceYear.id), (await searchParams).ke);
  const backHref = `/admin/kelas/kenaikan?dari=${sourceYear.id}${target ? `&ke=${target.id}` : ""}`;

  if (!target || target.startDate <= sourceYear.endDate) {
    return (
      <>
        <BackLink href={backHref} label="Kenaikan kelas" />
        <PageHeader title={`Kenaikan ${source.name}`} />
        <p className="surface p-5">
          Belum ada tahun ajaran setelah {sourceYear.name}.{" "}
          <Link href="/admin/tahun-ajaran/baru" className="font-medium text-primary underline underline-offset-4">
            Tambahkan tahun ajarannya
          </Link>{" "}
          lebih dulu.
        </p>
      </>
    );
  }

  const [targetClasses, sourceYearClasses, studentsByClass] = await Promise.all([
    prisma.schoolClass.findMany({ where: { academicYearId: target.id }, select: CLASS_SELECT }),
    prisma.schoolClass.findMany({ where: { academicYearId: sourceYear.id }, select: CLASS_SELECT }),
    getPromotionStudents([source.id], sourceYear, target),
  ]);
  targetClasses.sort(compareClasses);
  const students = studentsByClass.get(source.id) ?? [];
  const pending = students.filter((s) => outcomeOf(s, source.grade) === "pending");
  const processed = students.filter((s) => outcomeOf(s, source.grade) !== "pending");
  const proposal = proposeTarget(source, targetClasses, sourceYearClasses);
  const repeat = proposeRepeat(source, targetClasses);
  const nextGrade = targetClasses.filter((c) => c.grade === source.grade + 1);
  const sameGrade = targetClasses.filter((c) => c.grade === source.grade);
  const graduates = canGraduate(source);
  const beforeTargetStart = schoolNow().date < isoDate(target.startDate);
  const undoable = processed.filter((s) => outcomeOf(s, source.grade) !== "left");

  return (
    <>
      <BackLink href={backHref} label="Kenaikan kelas" />
      <PageHeader
        title={`Kenaikan ${source.name}`}
        description={
          <>
            Tahun ajaran <strong>{sourceYear.name}</strong> → <strong>{target.name}</strong>
          </>
        }
      />

      <div className="flex flex-col gap-8">
        {students.length === 0 ? (
          <p className="surface p-5">Tidak ada siswa di {source.name} pada akhir tahun ajaran {sourceYear.name}.</p>
        ) : pending.length === 0 ? (
          <p className="rounded-lg border border-success/40 bg-success/5 p-4 text-base" role="status">
            Semua siswa {source.name} sudah diproses.{" "}
            <Link href={backHref} className="font-medium underline underline-offset-4">
              Lanjut ke kelas berikutnya
            </Link>
          </p>
        ) : nextGrade.length === 0 && !graduates ? (
          <section className="surface flex flex-col items-start gap-3 p-6">
            <h2 className="text-lg font-semibold">
              Belum ada kelas {gradeLabel(source.grade + 1)} di {target.name}
            </h2>
            <p>Tambahkan kelas tujuannya lebih dulu, lalu kembali ke halaman ini.</p>
            <Link
              href={`/admin/kelas/baru?tahun=${target.id}&tingkat=${source.grade + 1}&jurusan=${source.majorId}&rombel=${source.section}&kembali=${source.id}`}
              className={buttonVariants()}
            >
              Tambah kelas di {target.name}
            </Link>
          </section>
        ) : (
          <>
            {proposal.kind === "missing" && (
              <p className="max-w-3xl rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm" role="status">
                Kelas {classNameFor(proposal.grade, source.major.code, source.section)} belum ada di {target.name}. Pilih kelas tujuan lain di
                bawah, atau{" "}
                <Link
                  href={`/admin/kelas/baru?tahun=${target.id}&tingkat=${proposal.grade}&jurusan=${source.majorId}&rombel=${source.section}&kembali=${source.id}`}
                  className="font-medium underline underline-offset-4"
                >
                  tambahkan kelasnya dulu
                </Link>
                .
              </p>
            )}
            <PromotionForm
            action={promoteClass.bind(null, source.id, target.id)}
            sourceName={source.name}
            targetYearName={target.name}
            targetOptions={nextGrade.map((c) => ({ value: c.id, label: c.name }))}
            canGraduate={graduates}
            defaultTarget={proposal.kind === "class" ? String(proposal.class.id) : proposal.kind === "graduate" ? "LULUS" : ""}
            repeatOptions={sameGrade.map((c) => ({ value: c.id, label: c.name }))}
            defaultRepeat={repeat?.id ?? null}
            students={pending.map((s) => ({ id: s.id, name: s.name, nis: s.nis }))}
            closeOn={formatDay(sourceYear.endDate)}
            startOn={formatDay(target.startDate)}
          />
          </>
        )}

        {processed.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="processed-heading">
            <h2 id="processed-heading" className="text-lg font-semibold">
              Sudah diproses ({processed.length})
            </h2>
            <div className="surface overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>NIS</TableHead>
                    <TableHead>Hasil</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {processed.map((s) => {
                    const outcome = outcomeOf(s, source.grade) as Exclude<PromotionOutcome, "pending">;
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">
                          <Link href={`/admin/siswa/${s.id}`} className="underline-offset-4 hover:underline">
                            {s.name}
                          </Link>
                        </TableCell>
                        <TableCell className="tabular-nums">{s.nis}</TableCell>
                        <TableCell>
                          <Badge variant={outcome === "repeated" ? "warning" : outcome === "left" ? "secondary" : "success"}>{OUTCOME_LABEL[outcome]}</Badge>
                          {s.targetClass && <span className="ml-2">{s.targetClass.name}</span>}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {undoable.length > 0 &&
              (beforeTargetStart ? (
                <div className="flex max-w-2xl flex-col gap-2">
                  <p className="text-sm text-muted-foreground">
                    Salah proses? Kenaikan kelas ini bisa dibatalkan sampai tahun ajaran {target.name} dimulai ({formatDay(target.startDate)}).
                  </p>
                  <ConfirmActionButton
                    action={undoPromotion.bind(null, source.id, target.id)}
                    label={`Batalkan kenaikan ${source.name}`}
                    confirmLabel={`${undoable.length} siswa dikembalikan ke ${source.name} (${sourceYear.name}) dan kelasnya di ${target.name} dihapus. Lanjutkan?`}
                    variant="destructive"
                  />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Tahun ajaran {target.name} sudah dimulai. Perbaiki kelas siswa satu per satu lewat halaman siswa (Pindah kelas).
                </p>
              ))}
          </section>
        )}
      </div>
    </>
  );
}
