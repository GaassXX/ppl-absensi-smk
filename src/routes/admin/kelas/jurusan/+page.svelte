<script lang="ts">
  // I4-03: jurusan jarang berubah, jadi dikelola di bawah menu Kelas.
  import { BackLink, EditLink, EmptyRow } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import MajorForm from "./major-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href="/admin/kelas" label="Kelas" />
<PageHeader title="Jurusan" description="Kompetensi atau konsentrasi keahlian. Kode jurusan dipakai untuk nama kelas." />
<div class="grid gap-8 lg:grid-cols-[1fr_24rem]">
  <div class="surface overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Kode</TableHead>
          <TableHead>Nama</TableHead>
          <TableHead class="text-right">Kelas</TableHead>
          <TableHead class="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#if data.majors.length === 0}
          <EmptyRow colSpan={4}>Belum ada jurusan. Tambahkan lewat form di samping.</EmptyRow>
        {/if}
        {#each data.majors as m (m.id)}
          <TableRow>
            <TableCell class="font-semibold">{m.code}</TableCell>
            <TableCell>{m.name}</TableCell>
            <TableCell class="text-right tabular-nums">{m.classCount}</TableCell>
            <TableCell class="text-right">
              <EditLink href="/admin/kelas/jurusan/{m.id}" />
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </div>
  <section class="flex flex-col gap-3" aria-labelledby="add-major">
    <h2 id="add-major" class="font-semibold">Tambah jurusan</h2>
    <MajorForm action="?/create" class="surface flex flex-col gap-5 p-5" />
  </section>
</div>
