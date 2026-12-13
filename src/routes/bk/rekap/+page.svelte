<script lang="ts">
  // Rekap kelas untuk Guru BK (src/app/bk/rekap/page.tsx).
  import { REPORT_DESCRIPTION } from "#lib/attendance/labels.js";
  import ClassReportTable from "#lib/components/attendance/class-report-table.svelte";
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import ReportKindTabs from "#lib/components/attendance/report-kind-tabs.svelte";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const select = $derived({
    name: "kelas",
    label: "Kelas",
    value: data.selectedName,
    options: data.classNames.map((c) => ({ value: c, label: c })),
  });
</script>

<PageHeader title="Rekap Kelas" description={REPORT_DESCRIPTION} />
<ReportKindTabs kind={data.kind} query={{ kelas: data.selectedName, dari: data.from, sampai: data.to }} />
<PeriodFilter from={data.from} to={data.to} {select} hidden={data.jenis} />
{#if !data.report}
  <p class="text-sm text-muted-foreground">Belum ada kelas pada tahun ajaran periode ini.</p>
{:else}
  <p class="mb-3 text-sm text-muted-foreground" data-testid="report-meta">
    Kelas {data.report.className} · {data.report.sessionCount}
    {data.kind === "HARIAN" ? "hari absen harian" : "sesi"} · {data.report.rows.length} siswa
  </p>
  <ClassReportTable
    report={data.report}
    attention={data.attention}
    studentHref={(id) => `/bk/siswa/${id}?dari=${data.from}&sampai=${data.to}`}
  />
{/if}
