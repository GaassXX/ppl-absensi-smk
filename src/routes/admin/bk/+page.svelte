<script lang="ts">
  import { AddButton, EditLink, EmptyRow, StatusBadge } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Konselor BK"
  description="Akun Guru BK untuk memantau siswa yang sering alpa atau terlambat. Guru BK bisa melihat kehadiran semua kelas tetapi tidak bisa mengubah data absensi."
>
  {#snippet action()}<AddButton href="/admin/bk/baru" label="Tambah Guru BK" />{/snippet}
</PageHeader>
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>NIP</TableHead>
        <TableHead>Nama</TableHead>
        <TableHead>Username</TableHead>
        <TableHead>Catatan</TableHead>
        <TableHead>Status</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.counselors.length === 0}<EmptyRow colSpan={6}>Belum ada akun Guru BK.</EmptyRow>{/if}
      {#each data.counselors as c (c.id)}
        <TableRow>
          <TableCell class="font-mono">{c.nip}</TableCell>
          <TableCell class="font-medium">{c.name}</TableCell>
          <TableCell class="font-mono text-muted-foreground">{c.user.username}</TableCell>
          <TableCell class="tabular-nums">{c.noteCount}</TableCell>
          <TableCell><StatusBadge active={c.user.isActive} /></TableCell>
          <TableCell class="text-right"><EditLink href="/admin/bk/{c.id}" /></TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
