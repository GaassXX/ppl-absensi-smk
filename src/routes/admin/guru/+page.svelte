<script lang="ts">
  import { AddButton, EditLink, EmptyRow, SearchBar, StatusBadge } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader title="Data Guru" description="{data.teachers.length} guru{data.query ? ' sesuai pencarian' : ''}.">
  {#snippet action()}<AddButton href="/admin/guru/baru" label="Tambah guru" />{/snippet}
</PageHeader>
<SearchBar q={data.query} placeholder="Cari nama, NIP, atau username" />
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>NIP</TableHead>
        <TableHead>Nama</TableHead>
        <TableHead>Username</TableHead>
        <TableHead>Jadwal</TableHead>
        <TableHead>Status</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.teachers.length === 0}<EmptyRow colSpan={6}>Belum ada data guru.</EmptyRow>{/if}
      {#each data.teachers as t (t.id)}
        <TableRow>
          <TableCell class="font-mono">{t.nip}</TableCell>
          <TableCell class="font-medium">{t.name}</TableCell>
          <TableCell class="font-mono text-muted-foreground">{t.user.username}</TableCell>
          <TableCell>{t.scheduleCount}</TableCell>
          <TableCell><StatusBadge active={t.user.isActive} /></TableCell>
          <TableCell class="text-right"><EditLink href="/admin/guru/{t.id}" /></TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
