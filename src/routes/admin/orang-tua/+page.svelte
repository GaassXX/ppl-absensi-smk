<script lang="ts">
  import { AddButton, EditLink, EmptyRow, SearchBar, StatusBadge } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader title="Data Orang Tua" description="Hubungkan orang tua ke anaknya dari halaman ubah siswa.">
  {#snippet action()}<AddButton href="/admin/orang-tua/baru" label="Tambah orang tua" />{/snippet}
</PageHeader>
<SearchBar q={data.query} placeholder="Cari nama, username, atau nama anak" />
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Nama</TableHead>
        <TableHead>Username</TableHead>
        <TableHead>Anak</TableHead>
        <TableHead>Status</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.parents.length === 0}<EmptyRow colSpan={5}>Belum ada data orang tua.</EmptyRow>{/if}
      {#each data.parents as p (p.id)}
        <TableRow>
          <TableCell class="font-medium">{p.name}</TableCell>
          <TableCell class="font-mono text-muted-foreground">{p.user.username}</TableCell>
          <TableCell class="whitespace-normal">
            {#if p.children.length === 0}
              <span class="text-muted-foreground">Belum terhubung</span>
            {:else}
              {p.children.join(", ")}
            {/if}
          </TableCell>
          <TableCell><StatusBadge active={p.user.isActive} /></TableCell>
          <TableCell class="text-right"><EditLink href="/admin/orang-tua/{p.id}" /></TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
