<script lang="ts">
  import Upload from "@lucide/svelte/icons/upload";
  import { formatDay } from "#lib/academic.js";
  import { AddButton, EditLink, EmptyRow, SearchBar } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { StudentStatus } from "#lib/enums.js";
  import { STUDENT_STATUS_LABEL } from "#lib/validation/master-data.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const STATUSES = Object.keys(STUDENT_STATUS_LABEL) as StudentStatus[];
  const statusOptions = [
    ...STATUSES.map((s) => ({ value: s, label: `Status: ${STUDENT_STATUS_LABEL[s]}` })),
    { value: "SEMUA", label: "Status: semua" },
  ];
  const linkClass = "font-medium text-primary underline underline-offset-4";
</script>

<PageHeader title="Data Siswa">
  {#snippet description()}
    {data.total} siswa{data.filtered ? " sesuai pencarian" : " aktif"}
    {#if data.year}
      · kelas menurut tahun ajaran <strong>{data.year.name}</strong>{data.refDate !== data.today
        ? ` per ${formatDay(data.refDate)}`
        : ""}
    {/if}
  {/snippet}
  {#snippet action()}
    <div class="flex flex-wrap gap-2">
      <a
        href={data.selectedClass ? `/admin/siswa/impor?kelas=${data.selectedClass.id}` : "/admin/siswa/impor"}
        class={legacyButtonVariants({ variant: "outline" })}
      >
        <Upload aria-hidden="true" />
        Impor CSV
      </a>
      <AddButton
        href={data.selectedClass ? `/admin/siswa/baru?kelas=${encodeURIComponent(data.selectedClass.name)}` : "/admin/siswa/baru"}
        label="Tambah siswa"
      />
    </div>
  {/snippet}
</PageHeader>

{#if data.years.length > 1}
  <nav class="mb-3 flex flex-wrap items-center gap-2 text-sm" aria-label="Tahun ajaran">
    <span class="text-muted-foreground">Tahun ajaran:</span>
    {#each data.years as y (y.id)}
      <a
        href={y.isCurrent ? "/admin/siswa" : `/admin/siswa?tahun=${y.id}`}
        aria-current={y.id === data.year?.id ? "page" : undefined}
        class={y.id === data.year?.id
          ? "rounded-full bg-primary px-3 py-1.5 font-medium text-primary-foreground"
          : "rounded-full bg-muted px-3 py-1.5 text-muted-foreground hover:text-foreground"}
      >
        {y.name}{y.isCurrent ? " (berjalan)" : ""}
      </a>
    {/each}
  </nav>
{/if}

<SearchBar
  q={data.query}
  placeholder="Cari nama, NIS, atau NISN"
  hidden={data.hidden}
  filters={[
    { name: "kelas", value: data.selectedClass?.name, label: "Kelas", options: data.classNames },
    { name: "status", value: data.status, label: "Status", allLabel: null, options: statusOptions },
  ]}
/>

<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>NIS / NISN</TableHead>
        <TableHead>Nama</TableHead>
        <TableHead>Kelas</TableHead>
        <TableHead>Orang tua</TableHead>
        <TableHead>Status</TableHead>
        <TableHead class="text-right">Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.rows.length === 0}
        <EmptyRow colSpan={6}>
          {#if data.filtered}
            Tidak ada siswa yang sesuai pencarian.
          {:else}
            Belum ada siswa. <a href="/admin/siswa/impor" class={linkClass}>Impor satu kelas dari CSV</a> atau tambahkan satu per satu.
          {/if}
        </EmptyRow>
      {/if}
      {#each data.rows as s (s.id)}
        <TableRow>
          <TableCell class="tabular-nums">
            {s.nis}
            <span class="block text-sm text-muted-foreground">{s.nisn ?? "NISN belum diisi"}</span>
          </TableCell>
          <TableCell class="font-medium">{s.name}</TableCell>
          <TableCell>
            {#if s.className}{s.className}{:else}<span class="text-muted-foreground">-</span>{/if}
          </TableCell>
          <TableCell class="text-muted-foreground">{s.parentName ?? "-"}</TableCell>
          <TableCell>
            <div class="flex flex-wrap gap-1">
              {#if s.status !== "AKTIF"}
                <Badge variant="outline">{STUDENT_STATUS_LABEL[s.status]}</Badge>
              {:else if !s.isActive}
                <Badge variant="destructive">Akun nonaktif</Badge>
              {:else}
                <Badge variant="success">Aktif</Badge>
              {/if}
              <!-- Siswa yang belum pernah login dengan password awal = NIS (PU-14). -->
              {#if s.isActive && s.mustChangePassword}<Badge variant="warning">Password awal</Badge>{/if}
            </div>
          </TableCell>
          <TableCell class="text-right"><EditLink href="/admin/siswa/{s.id}" /></TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
{#if data.total > data.limit}
  <p class="mt-3 text-sm text-muted-foreground">
    Menampilkan {data.limit} dari {data.total} siswa. Persempit dengan pencarian atau filter kelas.
  </p>
{/if}
