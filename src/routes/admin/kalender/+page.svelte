<script lang="ts">
  import { EVENT_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import { classLabel } from "#lib/attendance/source.js";
  import { AddButton, EditLink, EmptyRow } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { dateToTime } from "#lib/schedule-time.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Kalender Sekolah"
  description="Hari libur dan kegiatan sekolah. Alpa hanya dihitung dari sesi pelajaran yang benar-benar dibuka, jadi kalender ini terutama mencegah sesi dibuka di hari libur dan memberi keterangan di riwayat siswa."
>
  {#snippet action()}<AddButton href="/admin/kalender/baru" label="Tambah" />{/snippet}
</PageHeader>
<p class="mb-3 text-sm">
  {#if data.showPast}
    <a href="/admin/kalender" class="underline underline-offset-4">Tampilkan yang akan datang saja</a>
  {:else}
    <a href="/admin/kalender?lalu=1" class="underline underline-offset-4">Tampilkan semua, termasuk yang sudah lewat</a>
  {/if}
</p>
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Tanggal</TableHead>
        <TableHead>Nama</TableHead>
        <TableHead>Jenis</TableHead>
        <TableHead>Kelas</TableHead>
        <TableHead>Absensi</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.events.length === 0}<EmptyRow colSpan={6}>Belum ada hari libur atau kegiatan.</EmptyRow>{/if}
      {#each data.events as e (e.id)}
        <TableRow>
          <TableCell class="whitespace-nowrap">{formatLeaveRange(e.dateFrom, e.dateTo)}</TableCell>
          <TableCell class="font-medium">
            <a href="/admin/kalender/{e.id}" class="underline-offset-4 hover:underline">{e.name}</a>
          </TableCell>
          <TableCell>
            <Badge variant={e.type === "LIBUR" ? "secondary" : "info"}>{EVENT_TYPE_LABEL[e.type]}</Badge>
          </TableCell>
          <TableCell class="max-w-56 whitespace-normal">
            {classLabel(e.classes.length ? e.classes.map((c) => c.class) : null)}
          </TableCell>
          <TableCell class="text-sm text-muted-foreground">
            {e.teacher && e.startTime && e.endTime
              ? `${e.teacher.name} · ${dateToTime(e.startTime)}-${dateToTime(e.endTime)} · ${e.sessionCount} sesi`
              : "-"}
          </TableCell>
          <TableCell class="text-right"><EditLink href="/admin/kalender/{e.id}" /></TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
