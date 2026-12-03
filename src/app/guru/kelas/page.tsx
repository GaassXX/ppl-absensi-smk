import Link from "next/link";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { ClassReportTable, REPORT_DESCRIPTION } from "@/components/attendance/class-report-table";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/homeroom";
import { getAttentionSettings } from "@/lib/settings";
import { getClassReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";
import { enrolledOn } from "@/lib/academic";

/** MD-04: wali kelas memantau rekap kehadiran murid-muridnya. */
export default async function HomeroomPage({ searchParams }: PageProps<"/guru/kelas">) {
  const { homeroomClasses } = await requireTeacher();
  if (homeroomClasses.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Kelas Saya</h1>
        <p className="text-sm text-muted-foreground">Anda belum ditetapkan sebagai wali kelas. Hubungi Admin TU.</p>
      </div>
    );
  }

  const sp = await searchParams;
  const requested = typeof sp.kelas === "string" ? sp.kelas.trim() : "";
  const cls = homeroomClasses.find((c) => c.name === requested) ?? homeroomClasses[0];
  const className = cls.name;
  // PU-05: kelas di alamat bukan kelas wali. Datanya tidak ditampilkan, tetapi beri tahu alasannya.
  const notHomeroom = requested !== "" && requested !== className;
  const today = schoolNow().date;
  const { from, to } = parsePeriod(sp.dari, sp.sampai, today);
  const [report, attention, pending] = await Promise.all([
    getClassReport(cls, from, to),
    getAttentionSettings(),
    prisma.leaveRequest.count({
      where: { status: "PENDING", type: { not: "DISPENSASI" }, student: { enrollments: { some: { classId: cls.id, ...enrolledOn(today) } } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Kelas Saya · {className}</h1>
        <p className="text-sm text-muted-foreground">{REPORT_DESCRIPTION}</p>
      </div>

      {notHomeroom && (
        <p role="status" className="surface border-warning/40 bg-warning/5 p-3 text-sm" data-testid="not-homeroom">
          Anda bukan wali kelas <strong>{requested.slice(0, 50)}</strong>. Ditampilkan kelas wali Anda, <strong>{className}</strong>.
        </p>
      )}

      {homeroomClasses.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Pilih kelas">
          {homeroomClasses.map((c) => (
            <Link
              key={c.id}
              href={`/guru/kelas?kelas=${encodeURIComponent(c.name)}&dari=${from}&sampai=${to}`}
              aria-current={c.id === cls.id ? "page" : undefined}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium",
                c.id === cls.id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
              )}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      {pending > 0 && (
        <Link href="/guru/izin" className="surface border-warning/40 bg-warning/5 p-3 text-sm hover:bg-warning/10">
          <strong>{pending}</strong> pengajuan izin/sakit menunggu konfirmasi Anda.
        </Link>
      )}

      <PeriodFilter from={from} to={to} hidden={{ kelas: className }} />
      <p className="text-sm text-muted-foreground" data-testid="report-meta">
        {report.sessionCount} sesi · {report.rows.length} siswa · tanda &quot;Perlu perhatian&quot; jika alpa ≥ {attention.alpaMin} atau terlambat ≥{" "}
        {attention.lateMin} dalam periode ini
      </p>
      <ClassReportTable report={report} attention={attention} studentHref={(id) => `/guru/kelas/siswa/${id}?dari=${from}&sampai=${to}`} />
    </div>
  );
}
