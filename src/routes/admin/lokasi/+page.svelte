<script lang="ts">
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import { AddButton, EditLink, EmptyRow } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { mapsUrl } from "#lib/maps.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const hasActive = $derived(data.locations.some((l) => l.isActive));
</script>

<PageHeader title="Lokasi Sekolah" description="Titik dan radius untuk validasi lokasi (geofencing) saat siswa absen.">
  {#snippet action()}<AddButton href="/admin/lokasi/baru" label="Tambah lokasi" />{/snippet}
</PageHeader>
{#if !hasActive}
  <p class="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
    Belum ada lokasi aktif. Siswa tidak akan bisa absen sampai satu lokasi diaktifkan.
  </p>
{/if}
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Nama</TableHead>
        <TableHead>Koordinat</TableHead>
        <TableHead>Radius</TableHead>
        <TableHead>Status</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.locations.length === 0}<EmptyRow colSpan={5}>Belum ada lokasi.</EmptyRow>{/if}
      {#each data.locations as l (l.id)}
        <TableRow>
          <TableCell class="font-medium">{l.name}</TableCell>
          <TableCell>
            <a
              href={mapsUrl(String(l.latitude), String(l.longitude))}
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-mono text-sm underline underline-offset-4"
            >
              {l.latitude}, {l.longitude}
              <ExternalLink class="size-3" aria-hidden="true" />
              <span class="sr-only">(buka di Google Maps)</span>
            </a>
          </TableCell>
          <TableCell class="tabular-nums">{l.radiusM} m</TableCell>
          <TableCell>
            {#if l.isActive}<Badge variant="success">Aktif</Badge>{:else}<Badge variant="outline">Tidak dipakai</Badge>{/if}
          </TableCell>
          <TableCell class="text-right">
            <EditLink href="/admin/lokasi/{l.id}" />
          </TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
