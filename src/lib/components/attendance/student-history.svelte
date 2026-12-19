<script lang="ts">
  // Ringkasan dan riwayat kehadiran satu siswa (student-history.tsx). Dipakai orang tua, admin, wali kelas, dan
  // Guru BK. Datanya dari studentHistoryView (#lib/server/attendance/history.ts): jam dan tanggal sudah berupa teks.
  import { LEAVE_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import { PagedList } from "#lib/components/data-list/index.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { groupBy } from "#lib/pagination.js";
  import type { HistoryItem, StudentHistoryView } from "#lib/server/attendance/history.js";
  import CalendarEventList from "./calendar-event-list.svelte";
  import LeaveAttachment from "./leave-attachment.svelte";
  import LeaveStatusBadge from "./leave-status-badge.svelte";
  import ReportBadge from "./report-badge.svelte";

  let { report }: { report: StudentHistoryView } = $props();

  // D-31: riwayat dibagi per halaman, terbaru di atas. Riwayat per pelajaran dikelompokkan per hari, lima hari
  // (seminggu sekolah) per halaman. Daftar lain sepuluh baris per halaman.
  const DAYS_PER_PAGE = 5;
  const ROWS_PER_PAGE = 10;
  const lessonDays = $derived(groupBy(report.items, (item) => item.dayKey));

  const WARNING_TEXT = "text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning";

  const c = $derived(report.counts);
  const summary = $derived<[string, number, string][]>([
    ["Hadir", c.HADIR, "text-success"],
    ["Terlambat", c.TERLAMBAT, WARNING_TEXT],
    ["Izin", c.IZIN, "text-info"],
    ["Sakit", c.SAKIT, "text-info"],
    ["Dispensasi", c.DISPENSASI, "text-info"],
    // PU-10 dan D-27: hanya tampil jika ada, supaya biasanya tetap enam kotak.
    ...(c.PKL > 0 ? [["PKL", c.PKL, "text-info"] as [string, number, string]] : []),
    ...(c.MENUNGGU > 0 ? [["Izin menunggu", c.MENUNGGU, WARNING_TEXT] as [string, number, string]] : []),
    ["Alpa", c.ALPA, "text-destructive"],
  ]);
  // Satu baris penuh di tempat lebar: kotak Kehadiran ditambah kotak di atas. Nama kelas ditulis lengkap agar
  // Tailwind menemukannya.
  const wideCols = $derived(
    summary.length >= 8 ? "@5xl:grid-cols-9" : summary.length === 7 ? "@4xl:grid-cols-8" : "@3xl:grid-cols-7",
  );
  const leaveTitle = $derived(
    report.leaves.some((l) => l.type === "PKL") ? "Izin, sakit, dispensasi, dan PKL" : "Izin, sakit, dan dispensasi",
  );

  /** "Sen, 5 Okt 2026 · Budi Santoso · masuk 07:02 · selesai 08:40". Tanpa tanggal jika sudah ada judul hari. */
  // D-28: absen harian memakai kata "pagi" dan "pulang".
  const detail = (item: HistoryItem, daily: boolean, withDate: boolean) =>
    `${withDate ? `${item.dateText} · ` : ""}${item.teacherName}${item.checkInText ? ` · ${daily ? "pagi" : "masuk"} ${item.checkInText}` : ""}${
      item.checkOutText ? ` · ${daily ? "pulang" : "selesai"} ${item.checkOutText}` : ""
    }`;
</script>

{#snippet sessionList(items: HistoryItem[], daily = false, withDate = true)}
  <ul class="flex flex-col gap-2">
    {#each items as item (item.sessionId)}
      <li class="surface flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <div>
          <p class="font-semibold">{item.subject}</p>
          <p class="text-muted-foreground">{detail(item, daily, withDate)}</p>
          {#if item.manualReason}<p class="text-sm text-muted-foreground">Absen manual: {item.manualReason}</p>{/if}
        </div>
        <div class="flex flex-wrap gap-1">
          <ReportBadge status={item.status} />
          {#if item.manualReason}<Badge variant="outline">Manual</Badge>{/if}
          {#if item.checkoutMissing}<Badge variant="destructive">
              {daily ? "Tidak absen pulang" : "Tidak absen selesai"}
            </Badge>{/if}
        </div>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="flex flex-col gap-5">
  <!-- Label dan angka setiap kotak ditulis bersambung: di React tidak ada spasi di antaranya, dan tes membaca
       teksnya bersambung (misalnya "Sakit1"). Svelte mengubah baris baru di antara tag menjadi spasi, jadi
       Prettier tidak boleh memecahnya. -->
  <!-- Jumlah kolom mengikuti lebar tempat komponen ini dipasang (container query), bukan lebar layar: halaman siswa
       dan orang tua sempit, laporan admin lebar. Setiap kotak butuh sekitar 7 rem agar "Dispensasi" dan
       "Izin menunggu" tidak terpotong, jadi satu baris penuh baru dipakai jika lebarnya cukup. -->
  <div class="@container">
    <div class="grid grid-cols-3 gap-2 @lg:grid-cols-4 {wideCols}" data-testid="student-summary">
      <!-- prettier-ignore -->
      <div class="surface col-span-3 flex items-center justify-between gap-3 border-primary/20 bg-accent/40 p-4 @lg:order-last @lg:col-span-1 @lg:flex-col @lg:items-start @lg:justify-start @lg:gap-0 @lg:p-3"><p class="text-sm font-medium text-accent-foreground">Kehadiran</p><p class="text-2xl font-bold text-primary tabular-nums">{c.percent === null ? "-" : `${c.percent}%`}</p></div>
      {#each summary as [label, value, color] (label)}
        <!-- prettier-ignore -->
        <div class="surface p-3"><p class="text-sm text-muted-foreground">{label}</p><p class="text-2xl font-bold tabular-nums {value > 0 ? color : ''}">{value}</p></div>
      {/each}
    </div>
  </div>
  <p class="text-sm text-muted-foreground" data-testid="leave-days">
    Angka di atas dihitung per pelajaran. Untuk rapor (per hari): sakit <strong class="text-foreground">{c.hariSakit}</strong>
    hari, izin <strong class="text-foreground">{c.hariIzin}</strong> hari.
  </p>
  {#if c.PKL > 0}
    <p class="text-sm text-muted-foreground" data-testid="pkl-note">
      {c.PKL} pelajaran berlangsung saat siswa PKL. Tidak dihitung hadir maupun tidak hadir, jadi tidak memengaruhi persentase.
    </p>
  {/if}
  {#if c.MENUNGGU > 0}
    <p class="text-sm text-muted-foreground" data-testid="pending-note">
      {c.MENUNGGU} pelajaran tertutup izin yang masih menunggu konfirmasi wali kelas. Belum dihitung alpa; jika izinnya ditolak, pelajaran
      itu menjadi alpa.
    </p>
  {/if}
  {#if c.tidakSelesai > 0}
    <p
      class="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      data-testid="checkout-missing-note"
    >
      {c.tidakSelesai} kali hadir tetapi tidak absen selesai.
    </p>
  {/if}
  {#if c.manual > 0}
    <p class="text-sm text-muted-foreground" data-testid="manual-note">
      {c.manual} kehadiran dicatat manual oleh guru karena QR Code, HP, atau GPS bermasalah.
    </p>
  {/if}

  <section class="flex flex-col gap-2">
    <h2 class="font-semibold">Riwayat per pelajaran</h2>
    {#if report.items.length === 0}
      <p class="text-sm text-muted-foreground">Belum ada sesi absensi pada periode ini.</p>
    {:else}
      <PagedList items={lessonDays} size={DAYS_PER_PAGE} label="Halaman riwayat per pelajaran">
        {#snippet children(days)}
          <div class="flex flex-col gap-4" data-testid="lesson-history">
            {#each days as day (day.key)}
              <div class="flex flex-col gap-2" data-testid="history-day">
                <h3 class="text-sm font-semibold text-muted-foreground">{day.items[0].dayText}</h3>
                {@render sessionList(day.items, false, false)}
              </div>
            {/each}
          </div>
        {/snippet}
      </PagedList>
    {/if}
  </section>

  {#if report.eventItems.length > 0}
    <section class="flex flex-col gap-2" data-testid="event-history">
      <h2 class="font-semibold">Kehadiran kegiatan sekolah</h2>
      <p class="text-sm text-muted-foreground">
        Dicatat terpisah dan tidak memengaruhi rekap pelajaran: hadir {report.eventCounts.HADIR + report.eventCounts.TERLAMBAT} dari
        {report.eventCounts.total} sesi kegiatan.
      </p>
      <PagedList items={report.eventItems} size={ROWS_PER_PAGE} label="Halaman kehadiran kegiatan sekolah">
        {#snippet children(items)}{@render sessionList(items)}{/snippet}
      </PagedList>
    </section>
  {/if}

  {#if report.dailyItems.length > 0}
    <section class="flex flex-col gap-2" data-testid="daily-history">
      <h2 class="font-semibold">Absen harian (pagi dan pulang)</h2>
      <p class="text-sm text-muted-foreground">
        Dicatat wali kelas dan tidak memengaruhi rekap pelajaran: hadir pagi {report.dailyCounts.HADIR +
          report.dailyCounts.TERLAMBAT} dari {report.dailyCounts.total} hari, terlambat {report.dailyCounts.TERLAMBAT} kali{report
          .dailyCounts.tidakSelesai > 0
          ? `, tidak absen pulang ${report.dailyCounts.tidakSelesai} kali`
          : ""}.
      </p>
      <PagedList items={report.dailyItems} size={ROWS_PER_PAGE} label="Halaman absen harian">
        {#snippet children(items)}{@render sessionList(items, true)}{/snippet}
      </PagedList>
    </section>
  {/if}

  <CalendarEventList events={report.calendar} title="Hari libur dan kegiatan sekolah" />

  {#if report.leaves.length > 0}
    <section class="flex flex-col gap-2">
      <h2 class="font-semibold">{leaveTitle}</h2>
      <PagedList items={report.leaves} size={ROWS_PER_PAGE} label="Halaman izin">
        {#snippet children(leaves)}
          <ul class="flex flex-col gap-2">
            {#each leaves as l (l.id)}
              <li class="surface flex flex-col gap-1 p-3 text-sm">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-medium">{LEAVE_TYPE_LABEL[l.type]} · {formatLeaveRange(l.dateFrom, l.dateTo)}</span>
                  <LeaveStatusBadge status={l.status} type={l.type} />
                </div>
                <p class="text-muted-foreground">{l.type === "PKL" ? `Tempat PKL: ${l.reason}` : l.reason}</p>
                <LeaveAttachment attachment={l.attachment} />
              </li>
            {/each}
          </ul>
        {/snippet}
      </PagedList>
    </section>
  {/if}
</div>
