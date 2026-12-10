<script lang="ts">
  import { BackLink, EmptyRow } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href={data.targetId ? `/admin/jadwal?semester=${data.targetId}` : "/admin/jadwal"} label="Jadwal pelajaran" />
<PageHeader
  title="Salin Jadwal dari Semester Lain"
  description="Jadwal aktif di semester sumber disalin ke semester tujuan. Dari tahun ajaran lain, kelas dicocokkan berdasarkan nama. Jadwal yang tidak bisa disalin ditampilkan beserta alasannya."
/>
<form method="get" class="mb-6 flex flex-wrap items-end gap-3">
  <label class="flex flex-col gap-1 text-sm font-medium">
    Salin dari
    <select name="dari" value={data.sourceId === null ? "" : String(data.sourceId)} class={cn(selectClassName, "w-auto")}>
      <option value="">Pilih semester sumber</option>
      {#each data.sourceOptions as s (s.id)}
        <option value={String(s.id)}>{s.label}</option>
      {/each}
    </select>
  </label>
  <label class="flex flex-col gap-1 text-sm font-medium">
    Ke
    <select name="ke" value={data.targetId === null ? "" : String(data.targetId)} class={cn(selectClassName, "w-auto")}>
      {#each data.targetOptions as s (s.id)}
        <option value={String(s.id)}>{s.label}</option>
      {/each}
    </select>
  </label>
  <button type="submit" class={buttonVariants({ variant: "outline" })}>Lihat pratinjau</button>
</form>

{#if !data.plan}
  <p class="surface p-5 text-base text-muted-foreground">Belum ada semester lain yang punya jadwal untuk disalin.</p>
{:else if "error" in data.plan}
  <p class="surface border-destructive/30 bg-destructive/5 p-5 text-base text-destructive">{data.plan.error}</p>
{:else}
  {@const plan = data.plan}
  <div class="flex flex-col gap-4">
    <section class="surface flex flex-col gap-3 p-5" data-testid="copy-summary">
      <p class="text-base">
        Dari <strong>{plan.sourceLabel}</strong> ke <strong>{plan.targetLabel}</strong>:
        <strong>{plan.createCount} jadwal akan disalin</strong>{plan.skippedCount > 0
          ? `, ${plan.skippedCount} tidak disalin (lihat alasannya di tabel)`
          : ""}.
      </p>
      {#if plan.createCount > 0}
        <ConfirmActionButton
          action="?"
          fields={{ targetId: String(plan.targetId), sourceId: String(plan.sourceId) }}
          label="Salin {plan.createCount} jadwal"
          confirmLabel="Salin {plan.createCount} jadwal ke {plan.targetLabel}?"
          variant="default"
        />
      {/if}
    </section>
    <div class="surface overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Waktu</TableHead>
            <TableHead>Kelas</TableHead>
            <TableHead>Mata pelajaran</TableHead>
            <TableHead>Guru</TableHead>
            <TableHead>Hasil</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#if plan.rows.length === 0}<EmptyRow colSpan={5}>Semester sumber tidak punya jadwal aktif.</EmptyRow>{/if}
          {#each plan.rows as r (r.key)}
            <TableRow>
              <TableCell class="whitespace-nowrap">{r.when}</TableCell>
              <TableCell>{r.className}</TableCell>
              <TableCell>{r.subjectName}</TableCell>
              <TableCell>{r.teacherName}</TableCell>
              {#if r.reason}
                <TableCell class="text-destructive">Tidak disalin: {r.reason}</TableCell>
              {:else}
                <TableCell>Akan disalin</TableCell>
              {/if}
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    </div>
  </div>
{/if}
