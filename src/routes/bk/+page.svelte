<script lang="ts">
  // MD-08: siswa perlu perhatian untuk Guru BK (src/app/bk/page.tsx).
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader title={data.heading} description={data.description} />
<form method="get" class="mb-4 flex flex-wrap gap-2">
  <select name="kelas" value={data.className} aria-label="Filter kelas" class={cn(selectClassName, "w-auto")}>
    <option value="">Kelas: semua</option>
    {#each data.classNames as c (c)}
      <option value={c}>{c}</option>
    {/each}
  </select>
  <button type="submit" class={buttonVariants({ variant: "outline" })}>Terapkan</button>
</form>
<p class="mb-3 text-sm text-muted-foreground" data-testid="attention-meta">{data.rows.length} siswa perlu perhatian</p>
{#if data.rows.length === 0}
  <div class="rounded-xl border border-dashed bg-card/50 px-6 py-10 text-center text-sm text-muted-foreground">
    Tidak ada siswa yang melewati batas pada periode ini.
  </div>
{:else}
  <div class="surface overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Siswa</TableHead>
          <TableHead>Kelas</TableHead>
          <TableHead class="text-right">Alpa</TableHead>
          <TableHead class="text-right">Terlambat</TableHead>
          <TableHead class="text-right">Izin/Sakit</TableHead>
          <TableHead class="text-right">Kehadiran</TableHead>
          <TableHead>Tindak lanjut</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each data.rows as r (`${r.id}-${r.classId}`)}
          <TableRow>
            <TableCell>
              <a href="/bk/siswa/{r.id}?{data.period}" class="font-medium underline-offset-4 hover:underline">{r.name}</a>
              <span class="block text-sm text-muted-foreground">NIS {r.nis}</span>
            </TableCell>
            <TableCell>{r.className}</TableCell>
            <TableCell class="text-right tabular-nums {r.reasons.includes('ALPA') ? 'font-semibold text-destructive' : ''}">
              {r.counts.ALPA}
            </TableCell>
            <TableCell
              class="text-right tabular-nums {r.reasons.includes('TERLAMBAT')
                ? 'font-semibold text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning'
                : ''}"
            >
              {r.counts.TERLAMBAT}
            </TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.izinSakit}</TableCell>
            <TableCell class="text-right tabular-nums">{r.counts.percent === null ? "-" : `${r.counts.percent}%`}</TableCell>
            <TableCell>
              {#if r.openNotes}
                <Badge variant="warning">{r.openNotes} dalam proses</Badge>
              {:else}
                <span class="text-sm text-muted-foreground">Belum ada</span>
              {/if}
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </div>
{/if}
