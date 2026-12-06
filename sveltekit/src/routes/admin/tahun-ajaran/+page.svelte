<script lang="ts">
  import { formatDay } from "#lib/academic.js";
  import { AddButton, EditLink, EmptyRow } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Tahun Ajaran"
  description="Semester berjalan ditentukan otomatis dari tanggal hari ini. Jadwal pelajaran disusun per semester, dan kelas per tahun ajaran."
>
  {#snippet action()}<AddButton href="/admin/tahun-ajaran/baru" label="Tambah tahun ajaran" />{/snippet}
</PageHeader>
<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Tahun ajaran</TableHead>
        <TableHead>Semester Ganjil</TableHead>
        <TableHead>Semester Genap</TableHead>
        <TableHead>Kelas</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.years.length === 0}
        <EmptyRow colSpan={5}>
          Belum ada tahun ajaran. Mulai dengan menambahkan tahun ajaran yang sedang berjalan, lalu kelas dan jadwalnya.
        </EmptyRow>
      {/if}
      {#each data.years as y (y.id)}
        <TableRow data-testid="year-{y.name}">
          <TableCell>
            <span class="flex flex-wrap items-center gap-2 text-base font-semibold">
              {y.name}
              {#if y.isCurrent}<Badge variant="success">Berjalan</Badge>{/if}
            </span>
            <span class="text-sm text-muted-foreground">{formatDay(y.startDate)} sampai {formatDay(y.endDate)}</span>
          </TableCell>
          {#each y.semesters as s, i (i)}
            {#if s}
              <TableCell>
                <span class="whitespace-nowrap">
                  {formatDay(s.startDate)}
                  <span class="block text-sm text-muted-foreground">sampai {formatDay(s.endDate)}</span>
                </span>
                <span class="mt-1 flex flex-wrap items-center gap-2 text-sm">
                  {#if s.running}<Badge variant="success">Sedang berjalan</Badge>{/if}
                  <a
                    href="/admin/jadwal?semester={s.id}"
                    class="text-muted-foreground underline underline-offset-4 hover:text-primary"
                  >
                    {s.schedules} jadwal
                  </a>
                </span>
              </TableCell>
            {:else}
              <TableCell>-</TableCell>
            {/if}
          {/each}
          <TableCell>
            {#if y.classCount > 0}
              <a href="/admin/kelas?tahun={y.id}" class="underline underline-offset-4 hover:text-primary">{y.classCount} kelas</a>
            {:else}
              <a href="/admin/kelas?tahun={y.id}" class="font-medium text-primary underline underline-offset-4">
                Belum ada kelas, tambahkan
              </a>
            {/if}
          </TableCell>
          <TableCell class="text-right"><EditLink href="/admin/tahun-ajaran/{y.id}" /></TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
