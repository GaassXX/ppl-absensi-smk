import { Download } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { ClassReportTable, REPORT_DESCRIPTION } from "@/components/attendance/class-report-table";
import { buttonVariants } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { getClassNames } from "@/lib/queries/master-data";
import { getClassReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";

export default async function ReportPage({ searchParams }: PageProps<"/admin/laporan">) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const classNames = await getClassNames();
  const className = typeof params.kelas === "string" && classNames.includes(params.kelas) ? params.kelas : classNames[0];
  const { from, to } = parsePeriod(params.dari, params.sampai, schoolNow().date);

  const report = className ? await getClassReport(className, from, to) : null;
  const query = new URLSearchParams({ kelas: className ?? "", dari: from, sampai: to }).toString();

  return (
    <>
      <PageHeader
        title="Rekap Kehadiran"
        description={REPORT_DESCRIPTION}
        action={
          report && (
            <a href={`/admin/laporan/excel?${query}`} className={buttonVariants()} download>
              <Download aria-hidden />
              Unduh Excel
            </a>
          )
        }
      />
      <PeriodFilter
        from={from}
        to={to}
        select={{ name: "kelas", label: "Kelas", value: className ?? "", options: classNames.map((c) => ({ value: c, label: c })) }}
      />

      {!report ? (
        <p className="text-sm text-muted-foreground">Belum ada kelas. Tambahkan siswa atau jadwal lebih dulu.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" data-testid="report-meta">
            Kelas {report.className} · {report.sessionCount} sesi · {report.rows.length} siswa aktif
          </p>
          <ClassReportTable report={report} studentHref={(id) => `/admin/laporan/siswa/${id}?dari=${from}&sampai=${to}`} />
        </>
      )}
    </>
  );
}
