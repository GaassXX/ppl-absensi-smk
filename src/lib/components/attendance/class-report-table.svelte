<script lang="ts" module>
  /** Arti kolom yang tidak jelas dari namanya. Ditaruh di bagian lipat agar tidak memenuhi layar. */
  const COLUMN_NOTES: [string, string][] = [
    ["Menunggu", "Tidak absen dan izinnya belum dikonfirmasi wali kelas. Menjadi Alpa jika ditolak."],
    ["Alpa", "Tidak absen dan tidak ada izin, sakit, atau dispensasi."],
    ["Tidak selesai", "Hadir tetapi tidak absen selesai. Tidak mengurangi persentase."],
    ["Manual", "Kehadiran yang ditandai guru."],
    ["Kehadiran", "(Hadir + Terlambat + Dispensasi) dibagi jumlah sesi."],
    [
      "Hari izin, Hari sakit",
      "Dihitung per hari untuk rapor: hari sekolah kelas itu yang tertutup izin/sakit yang disetujui, tanpa hari libur dan tanpa hari siswa tetap hadir.",
    ],
  ];

  const COLS = [
    "Hadir",
    "Terlambat",
    "Izin",
    "Sakit",
    "Dispensasi",
    "Menunggu",
    "Alpa",
    "Tidak selesai",
    "Manual",
    "Kehadiran",
    "Hari izin",
    "Hari sakit",
  ];
</script>

<script lang="ts">
  // Tabel rekap per siswa untuk satu kelas (class-report-table.tsx). Dipakai Admin TU, wali kelas, dan Guru BK.
  import ChevronRight from "@lucide/svelte/icons/chevron-right";
  import { needsAttention, type AttentionThresholds } from "#lib/attendance/report-rules.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { ClassReport } from "#lib/server/attendance/report.js";

  let {
    report,
    studentHref,
    attention,
  }: {
    report: ClassReport;
    studentHref: (studentId: number) => string;
    /** Jika diisi, siswa yang melewati batas "perlu perhatian" diberi tanda. */
    attention?: AttentionThresholds;
  } = $props();

  const t = $derived(report.totals);
  const percent = (value: number | null) => (value === null ? "-" : `${value}%`);
</script>

<div class="flex flex-col gap-2">
  <!-- Di HP empat belas kolom tidak mungkin muat: tabel tetap digeser ke samping, tetapi nama siswa menempel di kiri
       (NIS pindah ke bawah nama) supaya tetap jelas angka milik siapa. -->
  <p class="text-sm text-muted-foreground md:hidden">Geser tabel ke kiri untuk melihat semua kolom.</p>
  <div class="surface overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead class="align-bottom max-md:hidden">NIS</TableHead>
          <TableHead
            class="align-bottom max-md:sticky max-md:left-0 max-md:z-[1] max-md:bg-[color-mix(in_oklch,var(--muted)_50%,var(--card))] max-md:shadow-[1px_0_0_var(--border)]"
          >
            Nama
          </TableHead>
          {#each COLS as c (c)}
            <!-- Kolom per hari (PU-11) dipisah garis dari kolom per sesi. Judul dua kata ("Tidak selesai") boleh
                 terlipat, supaya keempat belas kolom muat di layar laptop tanpa digeser. -->
            <TableHead class="text-right align-bottom whitespace-normal {c === 'Hari izin' ? 'border-l' : ''}">{c}</TableHead>
          {/each}
        </TableRow>
      </TableHeader>
      <TableBody>
        {#if report.rows.length === 0}
          <TableRow>
            <TableCell colspan={COLS.length + 2} class="py-8 text-center text-muted-foreground">
              Tidak ada siswa aktif di kelas ini.
            </TableCell>
          </TableRow>
        {/if}
        {#each report.rows as r (r.id)}
          {@const flagged = attention && needsAttention(r.counts, attention).length > 0}
          <TableRow>
            <TableCell class="font-mono max-md:hidden">{r.nis}</TableCell>
            <TableCell
              class="max-md:sticky max-md:left-0 max-md:z-[1] max-md:bg-card max-md:shadow-[1px_0_0_var(--border)] max-md:max-w-44 max-md:whitespace-normal"
            >
              <a
                href={studentHref(r.id)}
                class="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline md:min-h-0"
              >
                {r.name}
              </a>{#if flagged}<Badge variant="destructive" class="ml-2 max-md:ml-0">Perlu perhatian</Badge>{/if}
              <span class="block font-mono text-sm text-muted-foreground md:hidden">{r.nis}</span>
            </TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.HADIR}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.TERLAMBAT}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.IZIN}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.SAKIT}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.DISPENSASI}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.MENUNGGU}</TableCell>
            <TableCell class="text-right tabular-nums {r.counts.ALPA > 0 ? 'font-semibold text-destructive' : ''}">
              {r.counts.ALPA}
            </TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.tidakSelesai}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.manual}</TableCell>
            <TableCell class="text-right tabular-nums">{percent(r.counts.percent)}</TableCell>
            <TableCell class="border-l text-right tabular-nums">{r.counts.hariIzin}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.hariSakit}</TableCell>
          </TableRow>
        {/each}
      </TableBody>
      {#if report.rows.length > 0}
        <TableFooter>
          <TableRow>
            <TableCell colspan={2} class="max-md:hidden">Total</TableCell>
            <TableCell
              class="md:hidden max-md:sticky max-md:left-0 max-md:z-[1] max-md:bg-[color-mix(in_oklch,var(--muted)_50%,var(--card))] max-md:shadow-[1px_0_0_var(--border)]"
            >
              Total
            </TableCell>
            {#each [t.HADIR, t.TERLAMBAT, t.IZIN, t.SAKIT, t.DISPENSASI, t.MENUNGGU, t.ALPA, t.tidakSelesai, t.manual] as v, i (i)}
              <TableCell class="text-right tabular-nums">{v}</TableCell>
            {/each}
            <TableCell class="text-right tabular-nums">{percent(t.percent)}</TableCell>
            <TableCell class="border-l text-right tabular-nums">{t.hariIzin}</TableCell>
            <TableCell class="text-right tabular-nums">{t.hariSakit}</TableCell>
          </TableRow>
        </TableFooter>
      {/if}
    </Table>
  </div>
  <details class="group text-sm">
    <summary
      class="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"
    >
      <ChevronRight class="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
      Arti tiap kolom
    </summary>
    <div class="surface flex flex-col gap-3 p-4">
      <p>Kolom Hadir sampai Manual dihitung per pelajaran (sesi absensi).</p>
      <dl class="flex flex-col gap-2">
        {#each COLUMN_NOTES as [term, note] (term)}
          <div class="sm:flex sm:gap-3">
            <dt class="font-medium sm:w-40 sm:shrink-0">{term}</dt>
            <dd class="text-muted-foreground">{note}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </details>
</div>
