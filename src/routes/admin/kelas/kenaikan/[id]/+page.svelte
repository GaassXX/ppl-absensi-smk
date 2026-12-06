<script lang="ts">
  import { formatDay } from "#lib/academic.js";
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import PromotionForm from "../promotion-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const OUTCOME = {
    promoted: { label: "Naik", variant: "success" },
    repeated: { label: "Tinggal kelas", variant: "warning" },
    graduated: { label: "Lulus", variant: "success" },
    left: { label: "Keluar", variant: "secondary" },
  } as const;
  const linkClass = "font-medium underline underline-offset-4";
</script>

<BackLink href={data.backHref} label="Kenaikan kelas" />

{#if !data.promotion}
  <PageHeader title="Kenaikan {data.sourceName}" />
  <p class="surface p-5">
    Belum ada tahun ajaran setelah {data.sourceYearName}.
    <a href="/admin/tahun-ajaran/baru" class="font-medium text-primary underline underline-offset-4">Tambahkan tahun ajarannya</a>
    lebih dulu.
  </p>
{:else}
  {@const p = data.promotion}
  <PageHeader title="Kenaikan {data.sourceName}">
    {#snippet description()}
      Tahun ajaran <strong>{data.sourceYearName}</strong> → <strong>{p.target.name}</strong>
    {/snippet}
  </PageHeader>

  <div class="flex flex-col gap-8">
    {#if p.studentCount === 0}
      <p class="surface p-5">Tidak ada siswa di {data.sourceName} pada akhir tahun ajaran {data.sourceYearName}.</p>
    {:else if p.pending.length === 0}
      <p class="rounded-lg border border-success/40 bg-success/5 p-4 text-base" role="status">
        Semua siswa {data.sourceName} sudah diproses.
        <a href={data.backHref} class={linkClass}>Lanjut ke kelas berikutnya</a>
      </p>
    {:else if p.targetOptions.length === 0 && !p.canGraduate}
      <section class="surface flex flex-col items-start gap-3 p-6">
        <h2 class="text-lg font-semibold">Belum ada kelas {p.nextGradeLabel} di {p.target.name}</h2>
        <p>Tambahkan kelas tujuannya lebih dulu, lalu kembali ke halaman ini.</p>
        <a href={p.newClassHref} class={legacyButtonVariants()}>Tambah kelas di {p.target.name}</a>
      </section>
    {:else}
      {#if p.missingName}
        <p class="max-w-3xl rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm" role="status">
          Kelas {p.missingName} belum ada di {p.target.name}. Pilih kelas tujuan lain di bawah, atau
          <a href={p.newClassHref} class={linkClass}>tambahkan kelasnya dulu</a>.
        </p>
      {/if}
      <PromotionForm
        targetYearId={p.target.id}
        sourceName={data.sourceName}
        targetYearName={p.target.name}
        targetOptions={p.targetOptions}
        canGraduate={p.canGraduate}
        defaultTarget={p.defaultTarget}
        repeatOptions={p.repeatOptions}
        defaultRepeat={p.defaultRepeat}
        students={p.pending}
        closeOn={formatDay(p.sourceEndDate)}
        startOn={formatDay(p.target.startDate)}
      />
    {/if}

    {#if p.processed.length > 0}
      <section class="flex flex-col gap-3" aria-labelledby="processed-heading">
        <h2 id="processed-heading" class="text-lg font-semibold">Sudah diproses ({p.processed.length})</h2>
        <div class="surface overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>NIS</TableHead>
                <TableHead>Hasil</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {#each p.processed as s (s.id)}
                <TableRow>
                  <TableCell class="font-medium">
                    <a href="/admin/siswa/{s.id}" class="underline-offset-4 hover:underline">{s.name}</a>
                  </TableCell>
                  <TableCell class="tabular-nums">{s.nis}</TableCell>
                  <TableCell>
                    <Badge variant={OUTCOME[s.outcome].variant}>{OUTCOME[s.outcome].label}</Badge>
                    {#if s.targetClassName}<span class="ml-2">{s.targetClassName}</span>{/if}
                  </TableCell>
                </TableRow>
              {/each}
            </TableBody>
          </Table>
        </div>
        {#if p.undoableCount > 0}
          {#if p.beforeTargetStart}
            <div class="flex max-w-2xl flex-col gap-2">
              <p class="text-sm text-muted-foreground">
                Salah proses? Kenaikan kelas ini bisa dibatalkan sampai tahun ajaran {p.target.name} dimulai ({formatDay(
                  p.target.startDate,
                )}).
              </p>
              <ConfirmActionButton
                action="?/undo"
                fields={{ targetYearId: String(p.target.id) }}
                label="Batalkan kenaikan {data.sourceName}"
                confirmLabel="{p.undoableCount} siswa dikembalikan ke {data.sourceName} ({data.sourceYearName}) dan kelasnya di {p
                  .target.name} dihapus. Lanjutkan?"
                variant="destructive"
              />
            </div>
          {:else}
            <p class="text-sm text-muted-foreground">
              Tahun ajaran {p.target.name} sudah dimulai. Perbaiki kelas siswa satu per satu lewat halaman siswa (Pindah kelas).
            </p>
          {/if}
        {/if}
      </section>
    {/if}
  </div>
{/if}
