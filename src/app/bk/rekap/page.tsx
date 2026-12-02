import { PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { ClassReportTable, REPORT_DESCRIPTION } from "@/components/attendance/class-report-table";
import { requireRole } from "@/lib/dal";
import { getClassNames } from "@/lib/queries/master-data";
import { getAttentionSettings } from "@/lib/settings";
import { getClassReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";

/** Guru BK melihat rekap semua kelas (hanya baca). */
export default async function CounselorReportPage({ searchParams }: PageProps<"/bk/rekap">) {
  await requireRole("COUNSELOR");
  const params = await searchParams;
  const classNames = await getClassNames();
  const className = typeof params.kelas === "string" && classNames.includes(params.kelas) ? params.kelas : classNames[0];
  const { from, to } = parsePeriod(params.dari, params.sampai, schoolNow().date);
  const [report, attention] = await Promise.all([className ? getClassReport(className, from, to) : null, getAttentionSettings()]);

  return (
    <>
      <PageHeader title="Rekap Kelas" description={REPORT_DESCRIPTION} />
      <PeriodFilter
        from={from}
        to={to}
        select={{ name: "kelas", label: "Kelas", value: className ?? "", options: classNames.map((c) => ({ value: c, label: c })) }}
      />
      {!report ? (
        <p className="text-sm text-muted-foreground">Belum ada kelas.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" data-testid="report-meta">
            Kelas {report.className} · {report.sessionCount} sesi · {report.rows.length} siswa aktif
          </p>
          <ClassReportTable report={report} attention={attention} studentHref={(id) => `/bk/siswa/${id}?dari=${from}&sampai=${to}`} />
        </>
      )}
    </>
  );
}
