<script lang="ts">
  // MD-10: semua catatan tindak lanjut BK (src/app/bk/catatan/page.tsx).
  import { COUNSELING_STATUS_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Catatan BK"
  description="Catatan tindak lanjut per siswa. Buka siswa untuk menambah catatan atau mengubah status."
/>
<nav class="mb-4 flex gap-1" aria-label="Filter status">
  {#each data.tabs as t (t.value)}
    <a
      href="/bk/catatan?status={t.value}"
      aria-current={t.value === data.current ? "page" : undefined}
      class={cn(
        "rounded-md px-3 py-1.5 text-sm font-medium",
        t.value === data.current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
      )}
    >
      {t.label}
    </a>
  {/each}
</nav>
{#if data.notes.length === 0}
  <div class="rounded-xl border border-dashed bg-card/50 px-6 py-10 text-center text-sm text-muted-foreground">
    Belum ada catatan.
  </div>
{:else}
  <div class="surface overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal</TableHead>
          <TableHead>Siswa</TableHead>
          <TableHead>Catatan</TableHead>
          <TableHead>Guru BK</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each data.notes as n (n.id)}
          <TableRow>
            <TableCell class="whitespace-nowrap">{formatLeaveRange(n.date, n.date)}</TableCell>
            <TableCell>
              <a href="/bk/siswa/{n.student.id}" class="font-medium underline-offset-4 hover:underline">{n.student.name}</a>
              <span class="block text-sm text-muted-foreground">
                NIS {n.student.nis} · {n.className ?? "tidak terdaftar di kelas"}
              </span>
            </TableCell>
            <TableCell class="max-w-md whitespace-normal">{n.note}</TableCell>
            <TableCell class="text-muted-foreground">{n.counselor.name}</TableCell>
            <TableCell>
              <Badge variant={n.status === "SELESAI" ? "success" : "warning"}>{COUNSELING_STATUS_LABEL[n.status]}</Badge>
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </div>
{/if}
