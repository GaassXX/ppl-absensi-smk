import { ReportBadge } from "@/components/attendance/report-badge";
import { CalendarEventList } from "@/components/attendance/calendar-event-list";
import { Badge } from "@/components/ui/badge";
import { LEAVE_TYPE_LABEL, LeaveStatusBadge, formatLeaveRange } from "@/components/attendance/leave-badge";
import { config } from "@/lib/config";
import { formatDate, formatTime } from "@/lib/time";
import type { getStudentReport } from "@/lib/attendance/report";

type Report = NonNullable<Awaited<ReturnType<typeof getStudentReport>>>;
type Item = Report["items"][number];

/** Ringkasan dan riwayat kehadiran satu siswa. Dipakai orang tua, admin, wali kelas, dan Guru BK. */
export function StudentHistory({ report }: { report: Report }) {
  const c = report.counts;
  const summary: [string, number, string][] = [
    ["Hadir", c.HADIR, "text-success"],
    ["Terlambat", c.TERLAMBAT, "text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning"],
    ["Izin", c.IZIN, "text-info"],
    ["Sakit", c.SAKIT, "text-info"],
    ["Dispensasi", c.DISPENSASI, "text-info"],
    // PU-10: hanya tampil jika ada, supaya biasanya tetap enam kotak.
    ...(c.MENUNGGU > 0 ? [["Izin menunggu", c.MENUNGGU, "text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning"] as [string, number, string]] : []),
    ["Alpa", c.ALPA, "text-destructive"],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className={`grid grid-cols-3 gap-2 ${c.MENUNGGU > 0 ? "sm:grid-cols-8" : "sm:grid-cols-7"}`} data-testid="student-summary">
        <div className="surface col-span-3 flex items-center justify-between gap-3 border-primary/20 bg-accent/40 p-4 sm:order-last sm:col-span-1 sm:flex-col sm:items-start sm:justify-start sm:gap-0 sm:p-3">
          <p className="text-xs font-medium text-accent-foreground">Kehadiran</p>
          <p className="text-2xl font-bold text-primary tabular-nums">{c.percent === null ? "-" : `${c.percent}%`}</p>
        </div>
        {summary.map(([label, value, color]) => (
          <div key={label} className="surface p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-2xl font-bold tabular-nums ${value > 0 ? color : ""}`}>{value}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground" data-testid="leave-days">
        Angka di atas dihitung per pelajaran. Untuk rapor (per hari): sakit <strong className="text-foreground">{c.hariSakit}</strong> hari, izin{" "}
        <strong className="text-foreground">{c.hariIzin}</strong> hari.
      </p>
      {c.MENUNGGU > 0 && (
        <p className="text-sm text-muted-foreground" data-testid="pending-note">
          {c.MENUNGGU} pelajaran tertutup izin yang masih menunggu konfirmasi wali kelas. Belum dihitung alpa; jika izinnya ditolak, pelajaran
          itu menjadi alpa.
        </p>
      )}
      {c.tidakSelesai > 0 && (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" data-testid="checkout-missing-note">
          {c.tidakSelesai} kali hadir tetapi tidak absen selesai.
        </p>
      )}
      {c.manual > 0 && (
        <p className="text-sm text-muted-foreground" data-testid="manual-note">
          {c.manual} kehadiran dicatat manual oleh guru karena QR Code, HP, atau GPS bermasalah.
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Riwayat per pelajaran</h2>
        {report.items.length === 0 && <p className="text-sm text-muted-foreground">Belum ada sesi absensi pada periode ini.</p>}
        <SessionList items={report.items} />
      </section>

      {report.eventItems.length > 0 && (
        <section className="flex flex-col gap-2" data-testid="event-history">
          <h2 className="font-semibold">Kehadiran kegiatan sekolah</h2>
          <p className="text-sm text-muted-foreground">
            Dicatat terpisah dan tidak memengaruhi rekap pelajaran: hadir {report.eventCounts.HADIR + report.eventCounts.TERLAMBAT} dari{" "}
            {report.eventCounts.total} sesi kegiatan.
          </p>
          <SessionList items={report.eventItems} />
        </section>
      )}

      <CalendarEventList events={report.calendar} title="Hari libur dan kegiatan sekolah" />

      {report.leaves.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Izin, sakit, dan dispensasi</h2>
          <ul className="flex flex-col gap-2">
            {report.leaves.map((l) => (
              <li key={l.id} className="flex flex-col gap-1 surface p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {LEAVE_TYPE_LABEL[l.type]} · {formatLeaveRange(l.dateFrom, l.dateTo)}
                  </span>
                  <LeaveStatusBadge status={l.status} />
                </div>
                <p className="text-muted-foreground">{l.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SessionList({ items }: { items: Item[] }) {
  const tz = config.timezone;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.sessionId} className="flex flex-wrap items-center justify-between gap-2 surface p-3 text-sm">
          <div>
            <p className="font-semibold">{item.subject}</p>
            <p className="text-muted-foreground">
              {formatDate(item.openedAt, tz, { weekday: "short", month: "short" })} · {item.teacherName}
              {item.checkInAt && ` · masuk ${formatTime(item.checkInAt, tz)}`}
              {item.checkOutAt && ` · selesai ${formatTime(item.checkOutAt, tz)}`}
            </p>
            {item.manualReason && <p className="text-xs text-muted-foreground">Absen manual: {item.manualReason}</p>}
          </div>
          <div className="flex flex-wrap gap-1">
            <ReportBadge status={item.status} />
            {item.manualReason && <Badge variant="outline">Manual</Badge>}
            {item.checkoutMissing && <Badge variant="destructive">Tidak absen selesai</Badge>}
          </div>
        </li>
      ))}
    </ul>
  );
}
