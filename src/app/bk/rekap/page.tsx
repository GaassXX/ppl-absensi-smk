import { PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { ClassReportTable, REPORT_DESCRIPTION } from "@/components/attendance/class-report-table";
import { requireRole } from "@/lib/dal";
import { getClassesOn } from "@/lib/queries/academic";
import { getAttentionSettings } from "@/lib/settings";
import { getClassReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";

/** Guru BK melihat rekap semua kelas (hanya baca). */
export default async function CounselorReportPage({ searchParams }: PageProps<"/bk/rekap">) {
  await requireRole("COUNSELOR");
  const params = await searchParams;
  const { from, to } = parsePeriod(params.dari, params.sampai, schoolNow().date);
  // Kelas dari tahun ajaran periode yang dipilih, agar rekap tahun lalu tetap bisa dibuka.
  const classes = await getClassesOn(to);
  const selected = (typeof params.kelas === "string" && classes.find((c) => c.name === params.kelas)) || classes[0];
  const [report, attention] = await Promise.all([selected ? getClassReport(selected, from, to) : null, getAttentionSettings()]);

  return (
    <>
      <PageHeader title="Rekap Kelas" description={REPORT_DESCRIPTION} />
      <PeriodFilter
        from={from}
        to={to}
        select={{ name: "kelas", label: "Kelas", value: selected?.name ?? "", options: classes.map((c) => ({ value: c.name, label: c.name })) }}
      />
      {!report ? (
        <p className="text-sm text-muted-foreground">Belum ada kelas pada tahun ajaran periode ini.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" data-testid="report-meta">
            Kelas {report.className} · {report.sessionCount} sesi · {report.rows.length} siswa
          </p>
          <ClassReportTable report={report} attention={attention} studentHref={(id) => `/bk/siswa/${id}?dari=${from}&sampai=${to}`} />
        </>
      )}
    </>
  );
}
