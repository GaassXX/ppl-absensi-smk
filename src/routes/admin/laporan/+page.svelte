<script lang="ts">
  // Rekap kehadiran per kelas (src/app/admin/laporan/page.tsx).
  import Download from "@lucide/svelte/icons/download";
  import { REPORT_DESCRIPTION } from "#lib/attendance/labels.js";
  import ClassReportTable from "#lib/components/attendance/class-report-table.svelte";
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import ReportKindTabs from "#lib/components/attendance/report-kind-tabs.svelte";
  import PageHeader from "#lib/components/page-header.svelte";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const select = $derived({
    name: "kelas",
    label: "Kelas",
    value: data.selectedName,
    options: data.classNames.map((c) => ({ value: c, label: c })),
  });
</script>

<PageHeader title="Rekap Kehadiran" description={REPORT_DESCRIPTION}>
  {#snippet action()}
    {#if data.report}
      <!-- Atribut `download` membuat router SvelteKit melewatkan tautan ini, jadi file diunduh oleh browser. -->
      <a href="/admin/laporan/excel?{data.excelQuery}" class={buttonVariants()} download>
        <Download aria-hidden="true" />
        Unduh Excel
      </a>
    {/if}
  {/snippet}
</PageHeader>
<ReportKindTabs kind={data.kind} query={{ kelas: data.selectedName, dari: data.from, sampai: data.to }} />
<PeriodFilter from={data.from} to={data.to} {select} hidden={data.jenis} />

{#if !data.report}
  <p class="text-sm text-muted-foreground">
    Belum ada kelas pada tahun ajaran periode ini.
    <a href="/admin/kelas" class="font-medium text-foreground underline underline-offset-4">Buka menu Kelas</a>
  </p>
{:else}
  <p class="mb-3 text-sm text-muted-foreground" data-testid="report-meta">
    Kelas {data.report.className} · {data.report.sessionCount}
    {data.kind === "HARIAN" ? "hari absen harian" : "sesi"} · {data.report.rows.length} siswa
  </p>
  <ClassReportTable report={data.report} studentHref={(id) => `/admin/laporan/siswa/${id}?dari=${data.from}&sampai=${data.to}`} />
{/if}
