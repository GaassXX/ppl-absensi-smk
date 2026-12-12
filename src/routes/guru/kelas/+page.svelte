<script lang="ts">
  // MD-04: rekap kehadiran kelas wali (src/app/guru/kelas/page.tsx).
  import { REPORT_DESCRIPTION } from "#lib/attendance/labels.js";
  import ClassReportTable from "#lib/components/attendance/class-report-table.svelte";
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import ReportKindTabs from "#lib/components/attendance/report-kind-tabs.svelte";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if !data.homeroom}
  <div class="flex flex-col gap-2">
    <h1 class="text-2xl font-bold">Kelas Saya</h1>
    <p class="text-sm text-muted-foreground">Anda belum ditetapkan sebagai wali kelas. Hubungi Admin TU.</p>
  </div>
{:else}
  {@const { classes, cls, requested, from, to, report, kind, attention, pending } = data.homeroom}
  <div class="flex flex-col gap-4">
    <div>
      <h1 class="text-2xl font-bold">Kelas Saya · {cls.name}</h1>
      <p class="text-sm text-muted-foreground">{REPORT_DESCRIPTION}</p>
    </div>

    {#if requested !== null}
      <p role="status" class="surface border-warning/40 bg-warning/5 p-3 text-sm" data-testid="not-homeroom">
        Anda bukan wali kelas <strong>{requested}</strong>. Ditampilkan kelas wali Anda, <strong>{cls.name}</strong>.
      </p>
    {/if}

    {#if classes.length > 1}
      <nav class="flex flex-wrap gap-2" aria-label="Pilih kelas">
        {#each classes as c (c.id)}
          <a
            href="/guru/kelas?kelas={encodeURIComponent(c.name)}&dari={from}&sampai={to}"
            aria-current={c.id === cls.id ? "page" : undefined}
            class={cn(
              "rounded-full border px-4 py-2 text-sm font-medium",
              c.id === cls.id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
            )}
          >
            {c.name}
          </a>
        {/each}
      </nav>
    {/if}

    {#if pending > 0}
      <a href="/guru/izin" class="surface border-warning/40 bg-warning/5 p-3 text-sm hover:bg-warning/10">
        <strong>{pending}</strong> pengajuan izin/sakit menunggu konfirmasi Anda.
      </a>
    {/if}

    <div>
      <ReportKindTabs {kind} query={{ kelas: cls.name, dari: from, sampai: to }} />
      <PeriodFilter {from} {to} hidden={{ kelas: cls.name, ...(kind === "HARIAN" ? { jenis: "harian" } : {}) }} />
    </div>
    <p class="text-sm text-muted-foreground" data-testid="report-meta">
      {report.sessionCount}
      {kind === "HARIAN" ? "hari absen harian" : "sesi"} · {report.rows.length} siswa · tanda "Perlu perhatian" jika alpa ≥ {attention.alpaMin}
      atau terlambat ≥ {attention.lateMin} dalam periode ini
    </p>
    <ClassReportTable {report} {attention} studentHref={(id) => `/guru/kelas/siswa/${id}?dari=${from}&sampai=${to}`} />
  </div>
{/if}
