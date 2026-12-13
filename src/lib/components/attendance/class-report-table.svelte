<script lang="ts" module>
  /** Arti kolom yang tidak jelas dari namanya. Ditaruh di bagian lipat agar tidak memenuhi layar. */
  /** D-28: arti kolom rekap harian (absen harian wali kelas). */
  const DAILY_NOTES: [string, string][] = [
    ["Hadir, Terlambat", "Absen pagi. Terlambat jika lewat dari jam masuk ditambah batas terlambat."],
    ["Menunggu", "Tidak absen pagi dan izinnya belum dikonfirmasi wali kelas. Menjadi Alpa jika ditolak."],
    ["Alpa", "Absen harian dibuka, tetapi siswa tidak absen pagi dan tidak ada izin, sakit, dispensasi, atau PKL."],
    ["Tidak absen pulang", "Absen pagi tetapi tidak absen pulang. Tidak mengurangi persentase."],
    ["Kehadiran", "(Hadir + Terlambat + Dispensasi) dibagi jumlah hari absen harian dibuka, tanpa hari PKL."],
  ];

  const COLUMN_NOTES: [string, string][] = [
    ["Menunggu", "Tidak absen dan izinnya belum dikonfirmasi wali kelas. Menjadi Alpa jika ditolak."],
    ["Alpa", "Tidak absen dan tidak ada izin, sakit, atau dispensasi."],
    ["Tidak selesai", "Hadir tetapi tidak absen selesai. Tidak mengurangi persentase."],
    ["Manual", "Kehadiran yang ditandai guru."],
    ["PKL", "Pelajaran saat siswa PKL. Tidak dihitung hadir maupun tidak hadir. Kolom ini hanya muncul jika ada siswa PKL."],
    ["Kehadiran", "(Hadir + Terlambat + Dispensasi) dibagi jumlah sesi, tanpa sesi saat PKL."],
    [
      "Hari izin, Hari sakit",
      "Dihitung per hari untuk rapor: hari sekolah kelas itu yang tertutup izin/sakit yang disetujui, tanpa hari libur dan tanpa hari siswa tetap hadir.",
    ],
  ];

  const BASE_COLS = [
    "Hadir",
    "Terlambat",
    "Izin",
    "Sakit",
    "Dispensasi",
    "PKL",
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
  import Search from "@lucide/svelte/icons/search";
  import X from "@lucide/svelte/icons/x";
  import { needsAttention, type AttentionThresholds } from "#lib/attendance/report-rules.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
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
  // D-27: kolom PKL hanya muncul jika ada siswa PKL pada periode ini, supaya tabel biasa tetap muat di laptop.
  const hasPkl = $derived(t.PKL > 0);
  // D-28: rekap harian tidak punya kolom per hari (Izin dan Sakit sudah per hari), dan absen keduanya disebut absen pulang.
  const daily = $derived(report.kind === "HARIAN");
  const COLS = $derived(
    BASE_COLS.filter((c) => (hasPkl || c !== "PKL") && !(daily && c.startsWith("Hari "))).map((c) =>
      daily && c === "Tidak selesai" ? "Tidak absen pulang" : c,
    ),
  );
  const percent = (value: number | null) => (value === null ? "-" : `${value}%`);

  let query = $state("");
  const normalizedQuery = $derived(query.trim().toLowerCase());
  const filteredRows = $derived(
    normalizedQuery
      ? report.rows.filter((r) => r.name.toLowerCase().includes(normalizedQuery) || r.nis.toLowerCase().includes(normalizedQuery))
      : report.rows,
  );

  type Counts = ClassReport["totals"];

  function primaryStats(c: Counts) {
    return [
      { label: "Hadir", value: c.HADIR, danger: false },
      { label: "Telat", value: c.TERLAMBAT, danger: false },
      { label: "Izin", value: c.IZIN, danger: false },
      { label: "Sakit", value: c.SAKIT, danger: false },
      { label: "Alpa", value: c.ALPA, danger: c.ALPA > 0 },
    ];
  }

  function extraStats(c: Counts) {
    return [
      { label: "Dispensasi", value: c.DISPENSASI },
      ...(hasPkl ? [{ label: "PKL", value: c.PKL }] : []),
      { label: "Menunggu", value: c.MENUNGGU },
      { label: daily ? "Tidak pulang" : "Tidak selesai", value: c.tidakSelesai },
      { label: "Manual", value: c.manual },
      ...(daily
        ? []
        : [
            { label: "Hari izin", value: c.hariIzin },
            { label: "Hari sakit", value: c.hariSakit },
          ]),
    ];
  }
</script>

<div class="flex flex-col gap-3">
  {#if report.rows.length > 0}
    <div class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
      <div class="relative w-full md:max-w-sm">
        <Search
          class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          bind:value={query}
          placeholder="Cari nama atau NIS siswa..."
          aria-label="Cari nama atau NIS siswa"
          class="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {#if query}
          <button
            type="button"
            onclick={() => (query = "")}
            aria-label="Hapus pencarian"
            class="absolute inset-y-0 right-0 flex w-9 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground"
          >
            <X class="size-4" aria-hidden="true" />
          </button>
        {/if}
      </div>
      {#if normalizedQuery}
        <p class="text-xs text-muted-foreground">
          Menampilkan {filteredRows.length} dari {report.rows.length} siswa
        </p>
      {/if}
    </div>
  {/if}

  <!-- Tampilan HP: kartu vertikal ringkas agar tidak perlu menggeser 14 (atau 15) kolom ke samping. -->
  <div class="flex flex-col gap-3 md:hidden">
    {#if report.rows.length === 0}
      <div class="surface px-4 py-8 text-center text-sm text-muted-foreground">Tidak ada siswa aktif di kelas ini.</div>
    {:else}
      {#if !normalizedQuery}
        {@const totalExtras = extraStats(t)}
        {@const nonZeroTotalExtras = totalExtras.filter((s) => s.value > 0)}
        <section class="surface bg-muted/35 p-3.5" aria-label="Total kelas">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-sm font-semibold">Total Kelas</p>
              <p class="text-xs text-muted-foreground">{report.rows.length} siswa</p>
            </div>
            <div class="rounded-lg bg-card px-2.5 py-1 text-right ring-1 ring-border">
              <span class="block text-[10px] leading-tight text-muted-foreground">Kehadiran</span>
              <span class="text-sm font-bold tabular-nums">{percent(t.percent)}</span>
            </div>
          </div>
          <div class="mt-3 grid grid-cols-5 gap-1.5 rounded-lg bg-card p-2 text-center ring-1 ring-border/70">
            {#each primaryStats(t) as stat (stat.label)}
              <div>
                <span class="block text-[11px] text-muted-foreground">{stat.label}</span>
                <span class="text-sm font-semibold tabular-nums {stat.danger ? 'text-destructive' : ''}">{stat.value}</span>
              </div>
            {/each}
          </div>
          <details class="group mt-2.5">
            <summary
              class="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"
            >
              <span class="inline-flex items-center gap-1">
                <ChevronRight class="size-3.5 transition-transform group-open:rotate-90" aria-hidden="true" />
                Rincian lainnya
              </span>
              {#if nonZeroTotalExtras.length > 0}
                <span class="truncate text-[11px] tabular-nums">
                  {nonZeroTotalExtras.map((s) => `${s.label} ${s.value}`).join(" · ")}
                </span>
              {/if}
            </summary>
            <div class="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-card p-2.5 text-center ring-1 ring-border/70">
              {#each totalExtras as stat (stat.label)}
                <div>
                  <span class="block text-[11px] text-muted-foreground">{stat.label}</span>
                  <span class="text-xs font-semibold tabular-nums">{stat.value}</span>
                </div>
              {/each}
            </div>
          </details>
        </section>
      {/if}

      {#if filteredRows.length === 0}
        <div class="surface px-4 py-8 text-center text-sm text-muted-foreground">
          Tidak ada siswa yang cocok dengan "{query.trim()}".
        </div>
      {/if}

      {#each filteredRows as r (r.id)}
        {@const flagged = attention && needsAttention(r.counts, attention).length > 0}
        {@const extras = extraStats(r.counts)}
        {@const nonZeroExtras = extras.filter((s) => s.value > 0)}
        <article class="surface p-3.5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <a href={studentHref(r.id)} class="block truncate font-semibold text-foreground underline-offset-4 hover:underline">
                {r.name}
              </a>
              <div class="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span class="font-mono text-xs text-muted-foreground">{r.nis}</span>
                {#if flagged}<Badge variant="destructive">Perlu perhatian</Badge>{/if}
              </div>
            </div>
            <a
              href={studentHref(r.id)}
              class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-muted/60 px-2.5 py-1 text-right hover:bg-muted"
              aria-label="Rincian {r.name}"
            >
              <span>
                <span class="block text-[10px] leading-tight text-muted-foreground">Kehadiran</span>
                <span class="text-sm font-bold tabular-nums">{percent(r.counts.percent)}</span>
              </span>
              <ChevronRight class="size-4 text-muted-foreground" aria-hidden="true" />
            </a>
          </div>

          <div class="mt-3 grid grid-cols-5 gap-1.5 rounded-lg bg-muted/35 p-2 text-center">
            {#each primaryStats(r.counts) as stat (stat.label)}
              <div>
                <span class="block text-[11px] text-muted-foreground">{stat.label}</span>
                <span class="text-sm font-semibold tabular-nums {stat.danger ? 'text-destructive' : ''}">{stat.value}</span>
              </div>
            {/each}
          </div>

          <details class="group mt-2">
            <summary
              class="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"
            >
              <span class="inline-flex items-center gap-1">
                <ChevronRight class="size-3.5 transition-transform group-open:rotate-90" aria-hidden="true" />
                Rincian lainnya
              </span>
              {#if nonZeroExtras.length > 0}
                <span class="truncate text-[11px] tabular-nums">
                  {nonZeroExtras.map((s) => `${s.label} ${s.value}`).join(" · ")}
                </span>
              {/if}
            </summary>
            <div class="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-muted/35 p-2.5 text-center">
              {#each extras as stat (stat.label)}
                <div>
                  <span class="block text-[11px] text-muted-foreground">{stat.label}</span>
                  <span class="text-xs font-semibold tabular-nums">{stat.value}</span>
                </div>
              {/each}
            </div>
          </details>
        </article>
      {/each}
    {/if}
  </div>

  <!-- Tampilan desktop/web: tabel 14 (atau 15) kolom utuh (tidak diubah). -->
  <div class="surface hidden overflow-x-auto md:block">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead class="align-bottom">NIS</TableHead>
          <TableHead class="align-bottom">Nama</TableHead>
          {#each COLS as c (c)}
            <!-- Kolom per hari (PU-11) dipisah garis dari kolom per sesi. Judul dua kata ("Tidak selesai") boleh
                 terlipat, supaya semua kolom muat di layar laptop tanpa digeser. -->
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
        {:else if filteredRows.length === 0}
          <TableRow>
            <TableCell colspan={COLS.length + 2} class="py-8 text-center text-muted-foreground">
              Tidak ada siswa yang cocok dengan "{query.trim()}".
            </TableCell>
          </TableRow>
        {/if}
        {#each filteredRows as r (r.id)}
          {@const flagged = attention && needsAttention(r.counts, attention).length > 0}
          <TableRow>
            <TableCell class="font-mono">{r.nis}</TableCell>
            <!-- Tanda "Perlu perhatian" di bawah nama, bukan di sampingnya, supaya kolom Nama tidak melebar dan kolom
                 Kehadiran tetap terlihat tanpa menggeser tabel. -->
            <TableCell>
              <div class="flex flex-col items-start gap-1">
                <a href={studentHref(r.id)} class="font-medium underline-offset-4 hover:underline">{r.name}</a>
                {#if flagged}<Badge variant="destructive">Perlu perhatian</Badge>{/if}
              </div>
            </TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.HADIR}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.TERLAMBAT}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.IZIN}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.SAKIT}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.DISPENSASI}</TableCell>
            {#if hasPkl}<TableCell class="text-right tabular-nums">{r.counts.PKL}</TableCell>{/if}
            <TableCell class="text-right tabular-nums">{r.counts.MENUNGGU}</TableCell>
            <TableCell class="text-right tabular-nums {r.counts.ALPA > 0 ? 'font-semibold text-destructive' : ''}">
              {r.counts.ALPA}
            </TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.tidakSelesai}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.manual}</TableCell>
            <TableCell class="text-right tabular-nums">{percent(r.counts.percent)}</TableCell>
            {#if !daily}
              <TableCell class="border-l text-right tabular-nums">{r.counts.hariIzin}</TableCell>
              <TableCell class="text-right tabular-nums">{r.counts.hariSakit}</TableCell>
            {/if}
          </TableRow>
        {/each}
      </TableBody>
      {#if report.rows.length > 0 && !normalizedQuery}
        <TableFooter>
          <TableRow>
            <TableCell colspan={2}>Total</TableCell>
            {#each [t.HADIR, t.TERLAMBAT, t.IZIN, t.SAKIT, t.DISPENSASI, ...(hasPkl ? [t.PKL] : []), t.MENUNGGU, t.ALPA, t.tidakSelesai, t.manual] as v, i (i)}
              <TableCell class="text-right tabular-nums">{v}</TableCell>
            {/each}
            <TableCell class="text-right tabular-nums">{percent(t.percent)}</TableCell>
            {#if !daily}
              <TableCell class="border-l text-right tabular-nums">{t.hariIzin}</TableCell>
              <TableCell class="text-right tabular-nums">{t.hariSakit}</TableCell>
            {/if}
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
      <p>
        {daily
          ? "Kolom Hadir sampai Manual dihitung per hari, dari absen harian yang dibuka wali kelas. Rekap per pelajaran ada di tab Per pelajaran."
          : "Kolom Hadir sampai Manual dihitung per pelajaran (sesi absensi)."}
      </p>
      <dl class="flex flex-col gap-2">
        {#each daily ? DAILY_NOTES : COLUMN_NOTES as [term, note] (term)}
          <div class="sm:flex sm:gap-3">
            <dt class="font-medium sm:w-40 sm:shrink-0">{term}</dt>
            <dd class="text-muted-foreground">{note}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </details>
</div>
