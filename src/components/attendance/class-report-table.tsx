import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { getClassReport } from "@/lib/attendance/report";
import { needsAttention, type AttentionThresholds } from "@/lib/attendance/report-rules";

type Report = Awaited<ReturnType<typeof getClassReport>>;

export const REPORT_DESCRIPTION = "Rekap kehadiran tiap siswa dalam periode yang dipilih. Pilih nama siswa untuk melihat rinciannya.";

/** Arti kolom yang tidak jelas dari namanya. Ditaruh di bagian lipat agar tidak memenuhi layar. */
const COLUMN_NOTES: [string, string][] = [
  ["Menunggu", "Tidak absen dan izinnya belum dikonfirmasi wali kelas. Menjadi Alpa jika ditolak."],
  ["Alpa", "Tidak absen dan tidak ada izin, sakit, atau dispensasi."],
  ["Tidak selesai", "Hadir tetapi tidak absen selesai. Tidak mengurangi persentase."],
  ["Manual", "Kehadiran yang ditandai guru."],
  ["Kehadiran", "(Hadir + Terlambat + Dispensasi) dibagi jumlah sesi."],
  ["Hari izin, Hari sakit", "Dihitung per hari untuk rapor: hari sekolah kelas itu yang tertutup izin/sakit yang disetujui, tanpa hari libur dan tanpa hari siswa tetap hadir."],
];

/** Tabel rekap per siswa untuk satu kelas. Dipakai Admin TU, wali kelas, dan Guru BK. */
export function ClassReportTable({
  report,
  studentHref,
  attention,
}: {
  report: Report;
  studentHref: (studentId: number) => string;
  /** Jika diisi, siswa yang melewati batas "perlu perhatian" diberi tanda. */
  attention?: AttentionThresholds;
}) {
  const cols = ["Hadir", "Terlambat", "Izin", "Sakit", "Dispensasi", "Menunggu", "Alpa", "Tidak selesai", "Manual", "Kehadiran", "Hari izin", "Hari sakit"];
  const t = report.totals;
  // Kolom per hari (PU-11) dipisah garis dari kolom per sesi.
  const dayCol = (i: number) => (i === cols.indexOf("Hari izin") ? "border-l" : "");
  return (
    <div className="flex flex-col gap-2">
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NIS</TableHead>
              <TableHead>Nama</TableHead>
              {cols.map((c, i) => (
                <TableHead key={c} className={`text-right ${dayCol(i)}`}>
                  {c}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={cols.length + 2} className="py-8 text-center text-muted-foreground">
                  Tidak ada siswa aktif di kelas ini.
                </TableCell>
              </TableRow>
            )}
            {report.rows.map((r) => {
              const flagged = attention && needsAttention(r.counts, attention).length > 0;
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-mono">{r.nis}</TableCell>
                  <TableCell>
                    <Link href={studentHref(r.id)} className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline md:min-h-0">
                      {r.name}
                    </Link>
                    {flagged && (
                      <Badge variant="destructive" className="ml-2">
                        Perlu perhatian
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.HADIR}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.TERLAMBAT}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.IZIN}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.SAKIT}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.DISPENSASI}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.MENUNGGU}</TableCell>
                  <TableCell className={`text-right tabular-nums ${r.counts.ALPA > 0 ? "font-semibold text-destructive" : ""}`}>
                    {r.counts.ALPA}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.tidakSelesai}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.manual}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.percent === null ? "-" : `${r.counts.percent}%`}</TableCell>
                  <TableCell className="border-l text-right tabular-nums">{r.counts.hariIzin}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.counts.hariSakit}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          {report.rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>Total</TableCell>
                {[t.HADIR, t.TERLAMBAT, t.IZIN, t.SAKIT, t.DISPENSASI, t.MENUNGGU, t.ALPA, t.tidakSelesai, t.manual].map((v, i) => (
                  <TableCell key={i} className="text-right tabular-nums">
                    {v}
                  </TableCell>
                ))}
                <TableCell className="text-right tabular-nums">{t.percent === null ? "-" : `${t.percent}%`}</TableCell>
                <TableCell className="border-l text-right tabular-nums">{t.hariIzin}</TableCell>
                <TableCell className="text-right tabular-nums">{t.hariSakit}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>
      <details className="group text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden />
          Arti tiap kolom
        </summary>
        <div className="surface flex flex-col gap-3 p-4">
          <p>Kolom Hadir sampai Manual dihitung per pelajaran (sesi absensi).</p>
          <dl className="flex flex-col gap-2">
            {COLUMN_NOTES.map(([term, note]) => (
              <div key={term} className="sm:flex sm:gap-3">
                <dt className="font-medium sm:w-40 sm:shrink-0">{term}</dt>
                <dd className="text-muted-foreground">{note}</dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
    </div>
  );
}
