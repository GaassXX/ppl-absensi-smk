<script lang="ts">
  // I4-04: mata pelajaran, dikelompokkan Umum dan Kejuruan.
  import { AddButton, EditLink, EmptyRow } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { SUBJECT_GROUP_LABEL } from "#lib/validation/academic.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Mata Pelajaran"
  description="Mapel dipilih dari daftar ini saat menyusun jadwal. Mapel yang sudah dipakai jadwal hanya bisa dinonaktifkan."
>
  {#snippet action()}<AddButton href="/admin/mapel/baru" label="Tambah mapel" />{/snippet}
</PageHeader>
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Nama</TableHead>
        <TableHead>Kode</TableHead>
        <TableHead>Kelompok</TableHead>
        <TableHead class="text-right">Jadwal</TableHead>
        <TableHead>Status</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.subjects.length === 0}
        <EmptyRow colSpan={6}>
          Belum ada mapel.
          <a href="/admin/mapel/baru" class="font-medium text-primary underline underline-offset-4">Tambah mapel</a>
          sebelum menyusun jadwal.
        </EmptyRow>
      {/if}
      {#each data.subjects as s (s.id)}
        <TableRow class={s.isActive ? undefined : "text-muted-foreground"}>
          <TableCell class="font-medium">{s.name}</TableCell>
          <TableCell>{s.code ?? "-"}</TableCell>
          <TableCell>{SUBJECT_GROUP_LABEL[s.group]}</TableCell>
          <TableCell class="text-right tabular-nums">{s.scheduleCount}</TableCell>
          <TableCell>
            {#if s.isActive}<Badge variant="success">Aktif</Badge>{:else}<Badge variant="outline">Nonaktif</Badge>{/if}
          </TableCell>
          <TableCell class="text-right">
            <EditLink href="/admin/mapel/{s.id}" />
          </TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
