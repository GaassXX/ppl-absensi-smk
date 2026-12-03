import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { selectClassName } from "@/lib/styles";
import { GRADES, academicYearName, classNameFor, formatDay, gradeLabel, startYearOf } from "@/lib/academic";
import { copyClassesFromYear } from "../actions";
import { getPromotionOverview, getPromotionYears, type PromotionRow } from "./data";

/** I4-06: kenaikan kelas dan kelulusan, dikerjakan per kelas. */
export default async function PromotionPage({ searchParams }: PageProps<"/admin/kelas/kenaikan">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const { years, current, source, target, nextOfCurrent } = await getPromotionYears(sp.dari, sp.ke);
  const nextName = current && startYearOf(current.name) !== null ? academicYearName(startYearOf(current.name)! + 1) : "berikutnya";

  const header = (
    <>
      <BackLink href="/admin/kelas" label="Kelas" />
      <PageHeader
        title="Kenaikan Kelas"
        description="Setelah rapor dibagikan, pindahkan siswa ke kelas tahun ajaran berikutnya. Kerjakan per kelas; siswa kelas XII diproses sebagai lulus."
      />
    </>
  );

  const addYear = (
    <Link href="/admin/tahun-ajaran/baru" className={buttonVariants({ variant: "outline" })}>
      <CalendarPlus aria-hidden />
      Tambah tahun ajaran {nextName}
    </Link>
  );

  if (!source || !target) {
    return (
      <>
        {header}
        <section className="surface flex flex-col items-start gap-3 p-6">
          <h2 className="text-lg font-semibold">Tahun ajaran tujuan belum ada</h2>
          <p>
            Kenaikan kelas memindahkan siswa dari tahun ajaran {current?.name ?? "berjalan"} ke tahun ajaran {nextName}. Tambahkan tahun ajaran{" "}
            {nextName} lebih dulu, lalu salin daftar kelasnya.
          </p>
          {addYear}
        </section>
      </>
    );
  }

  const invalidPair = target.startDate <= source.endDate;
  const overview = invalidPair ? null : await getPromotionOverview(source, target);

  return (
    <>
      {header}

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Dari tahun ajaran
          <select name="dari" defaultValue={source.id} className={`${selectClassName} w-auto min-w-40`}>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
                {y.id === current?.id ? " (berjalan)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Ke tahun ajaran
          <select name="ke" defaultValue={target.id} className={`${selectClassName} w-auto min-w-40`}>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
                {y.id === current?.id ? " (berjalan)" : ""}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Tampilkan
        </button>
      </form>

      {!nextOfCurrent && current && target.id === current.id && (
        <p className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-3 text-sm">
          Tahun ajaran {nextName} belum dibuat. Untuk kenaikan dari {current.name}, tambahkan dulu tahun ajarannya.
          {addYear}
        </p>
      )}

      {invalidPair || !overview ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
          Tahun ajaran tujuan harus dimulai setelah tahun ajaran {source.name} berakhir ({formatDay(source.endDate)}).
        </p>
      ) : overview.sourceClasses.length === 0 ? (
        <p className="surface p-5">Tahun ajaran {source.name} belum punya kelas, jadi tidak ada siswa yang perlu dinaikkan.</p>
      ) : overview.targetClasses.length === 0 ? (
        <section className="surface flex flex-col items-start gap-3 p-6" data-testid="promotion-no-target-classes">
          <h2 className="text-lg font-semibold">Tahun ajaran {target.name} belum punya kelas</h2>
          <p>
            Salin daftar kelas dari {source.name} lebih dulu ({overview.sourceClasses.length} kelas). Siswa dan wali kelas tidak ikut disalin; siswa
            dipindahkan lewat halaman ini setelahnya.
          </p>
          <ConfirmActionButton
            action={copyClassesFromYear.bind(null, target.id, source.id, "kenaikan")}
            label={`Salin ${overview.sourceClasses.length} kelas dari ${source.name}`}
            confirmLabel={`Buat ${overview.sourceClasses.length} kelas di ${target.name} dengan nama yang sama seperti ${source.name}?`}
            variant="default"
          />
        </section>
      ) : (
        <Overview rows={overview.rows} targetYearId={target.id} sourceEnd={source.endDate} targetStart={target.startDate} />
      )}
    </>
  );
}

function Overview({ rows, targetYearId, sourceEnd, targetStart }: { rows: PromotionRow[]; targetYearId: number; sourceEnd: Date; targetStart: Date }) {
  const withStudents = rows.filter((r) => r.students.length > 0);
  const done = withStudents.filter((r) => r.counts.pending === 0).length;
  const pendingStudents = rows.reduce((sum, r) => sum + r.counts.pending, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="surface flex flex-col gap-1 p-4" data-testid="promotion-progress">
        <p className="text-base">
          <strong>
            {done} dari {withStudents.length} kelas
          </strong>{" "}
          sudah diproses
          {pendingStudents > 0 ? (
            <>
              {" "}
              · <strong>{pendingStudents} siswa</strong> belum diproses
            </>
          ) : (
            " · semua siswa sudah diproses"
          )}
          .
        </p>
        <p className="text-sm text-muted-foreground">
          Riwayat kelas lama ditutup pada {formatDay(sourceEnd)}. Kelas baru berlaku mulai {formatDay(targetStart)}, jadi rekap tahun ini tidak
          berubah.
        </p>
      </div>

      {GRADES.filter((g) => rows.some((r) => r.source.grade === g)).map((grade) => (
        <section key={grade} className="flex flex-col gap-3" aria-labelledby={`promo-grade-${grade}`}>
          <h2 id={`promo-grade-${grade}`} className="text-lg font-semibold">
            Kelas {gradeLabel(grade)}
          </h2>
          <div className="surface overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kelas asal</TableHead>
                  <TableHead className="text-right">Siswa</TableHead>
                  <TableHead>Usulan tujuan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows
                  .filter((r) => r.source.grade === grade)
                  .map((r) => (
                    <TableRow key={r.source.id} data-testid={`promotion-row-${r.source.name}`}>
                      <TableCell className="text-base font-semibold">{r.source.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.students.length}</TableCell>
                      <TableCell>
                        {r.proposal.kind === "class" ? (
                          r.proposal.class.name
                        ) : r.proposal.kind === "graduate" ? (
                          "Lulus"
                        ) : (
                          <span className="text-sm">
                            {classNameFor(r.proposal.grade, r.source.major.code, r.source.section)} belum ada; pilih kelas lain atau tambahkan dulu
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <PromotionStatus row={r} />
                      </TableCell>
                      <TableCell className="text-right">
                        {r.students.length > 0 && (
                          <Link
                            href={`/admin/kelas/kenaikan/${r.source.id}?ke=${targetYearId}`}
                            className={buttonVariants({ variant: r.counts.pending > 0 ? "default" : "outline", size: "sm" })}
                          >
                            {r.counts.pending > 0 ? "Proses" : "Lihat"}
                            <span className="sr-only"> {r.source.name}</span>
                          </Link>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}
    </div>
  );
}

function PromotionStatus({ row }: { row: PromotionRow }) {
  const { counts, students } = row;
  if (students.length === 0) return <span className="text-sm text-muted-foreground">Tidak ada siswa</span>;
  const parts = [
    counts.promoted && `${counts.promoted} naik`,
    counts.graduated && `${counts.graduated} lulus`,
    counts.repeated && `${counts.repeated} tinggal kelas`,
  ].filter(Boolean);
  if (counts.pending === students.length) return <Badge variant="secondary">Belum diproses</Badge>;
  return (
    <div className="flex flex-col items-start gap-1">
      {counts.pending > 0 ? <Badge variant="warning">{counts.pending} siswa belum diproses</Badge> : <Badge variant="success">Selesai</Badge>}
      {parts.length > 0 && <span className="text-sm text-muted-foreground">{parts.join(" · ")}</span>}
    </div>
  );
}
