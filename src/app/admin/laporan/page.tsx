import Link from "next/link";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { ClassReportTable, REPORT_DESCRIPTION } from "@/components/attendance/class-report-table";
import { buttonVariants } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { getClassesOn } from "@/lib/queries/academic";
import { getClassReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";

export default async function ReportPage({ searchParams }: PageProps<"/admin/laporan">) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { from, to } = parsePeriod(params.dari, params.sampai, schoolNow().date);
  // Kelas dari tahun ajaran periode yang dipilih, agar rekap tahun lalu tetap bisa dibuka.
  const classes = await getClassesOn(to);
  const selected = (typeof params.kelas === "string" && classes.find((c) => c.name === params.kelas)) || classes[0];

  const report = selected ? await getClassReport(selected, from, to) : null;
  const query = new URLSearchParams({ kelas: selected?.name ?? "", dari: from, sampai: to }).toString();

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
        select={{ name: "kelas", label: "Kelas", value: selected?.name ?? "", options: classes.map((c) => ({ value: c.name, label: c.name })) }}
      />

      {!report ? (
        <p className="text-sm text-muted-foreground">
          Belum ada kelas pada tahun ajaran periode ini.{" "}
          <Link href="/admin/kelas" className="font-medium text-foreground underline underline-offset-4">
            Buka menu Kelas
          </Link>
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground" data-testid="report-meta">
            Kelas {report.className} · {report.sessionCount} sesi · {report.rows.length} siswa
          </p>
          <ClassReportTable report={report} studentHref={(id) => `/admin/laporan/siswa/${id}?dari=${from}&sampai=${to}`} />
        </>
      )}
    </>
  );
}
