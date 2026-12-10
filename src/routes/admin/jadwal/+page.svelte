<script lang="ts">
  import Copy from "@lucide/svelte/icons/copy";
  import { formatDayRange } from "#lib/academic.js";
  import { AddButton, EditLink, EmptyRow } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import { DAY_LABELS, dateToTime } from "#lib/schedule-time.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if !data.semester}
  <PageHeader title="Jadwal Pelajaran" />
  <p class="surface p-5 text-base">
    Jadwal disusun per semester.
    <a href="/admin/tahun-ajaran/baru" class="font-medium text-primary underline underline-offset-4">Tambahkan tahun ajaran</a>
    beserta semesternya lebih dulu.
  </p>
{:else}
  {@const semester = data.semester}
  {@const filtered = !!data.selectedClass || !!data.teacherFilter}
  {@const addHref = `/admin/jadwal/baru?semester=${semester.id}${data.selectedClass ? `&kelas=${data.selectedClass.id}` : ""}`}
  <PageHeader title="Jadwal Pelajaran">
    {#snippet description()}
      <strong>{semester.label}</strong>{data.isCurrent ? " (berjalan)" : ""} · {formatDayRange(
        semester.startDate,
        semester.endDate,
      )}. Guru hanya bisa membuka sesi sesuai jadwal aktif di sini.
    {/snippet}
    {#snippet action()}
      <div class="flex flex-wrap gap-2">
        <a href="/admin/jadwal/salin?ke={semester.id}" class={buttonVariants({ variant: "outline" })}>
          <Copy aria-hidden="true" />
          Salin dari semester lain
        </a>
        <AddButton href={addHref} label="Tambah jadwal" />
      </div>
    {/snippet}
  </PageHeader>
  <form method="get" class="mb-4 flex flex-wrap gap-2">
    <select name="semester" value={String(semester.id)} aria-label="Semester" class={cn(selectClassName, "w-auto")}>
      {#each data.semesters as s (s.id)}
        <option value={String(s.id)}>{s.label}</option>
      {/each}
    </select>
    <select name="kelas" value={data.selectedClass?.name ?? ""} aria-label="Filter kelas" class={cn(selectClassName, "w-auto")}>
      <option value="">Kelas: semua</option>
      {#each data.classes as c (c.id)}
        <option value={c.name}>{c.name}</option>
      {/each}
    </select>
    <select
      name="guru"
      value={data.teacherFilter === null ? "" : String(data.teacherFilter)}
      aria-label="Filter guru"
      class={cn(selectClassName, "w-auto")}
    >
      <option value="">Guru: semua</option>
      {#each data.teacherOptions as t (t.value)}
        <option value={String(t.value)}>{t.label}</option>
      {/each}
    </select>
    <button type="submit" class={buttonVariants({ variant: "outline" })}>Terapkan</button>
  </form>
  <div class="surface overflow-x-auto">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Hari</TableHead>
          <TableHead>Jam</TableHead>
          <TableHead>Kelas</TableHead>
          <TableHead>Mata pelajaran</TableHead>
          <TableHead>Guru</TableHead>
          <TableHead class="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#if data.schedules.length === 0}
          <EmptyRow colSpan={6}>
            {#if data.selectedClass && !data.teacherFilter}
              {data.selectedClass.name} belum punya jadwal di {semester.label}.
              <a href={addHref} class="font-medium text-primary underline underline-offset-4">Tambah jadwal</a>
            {:else if data.teacherName && !data.selectedClass}
              {`${data.teacherName} belum punya jadwal di ${semester.label}.`}
            {:else if filtered}
              Tidak ada jadwal yang sesuai filter.
            {:else}
              Belum ada jadwal untuk {semester.label}.
              <a href={addHref} class="font-medium text-primary underline underline-offset-4">Tambah jadwal</a>
              atau
              <a href="/admin/jadwal/salin?ke={semester.id}" class="font-medium text-primary underline underline-offset-4">
                salin dari semester lain
              </a>.
            {/if}
          </EmptyRow>
        {/if}
        {#each data.schedules as s (s.id)}
          <TableRow class={s.isActive ? undefined : "text-muted-foreground"}>
            <TableCell>{DAY_LABELS[s.day]}</TableCell>
            <TableCell class="tabular-nums">{dateToTime(s.startTime)}-{dateToTime(s.endTime)}</TableCell>
            <TableCell>{s.class.name}</TableCell>
            <TableCell class="font-medium">
              <span class="flex flex-wrap items-center gap-2">
                {s.subject.name}
                {#if !s.isActive}<Badge variant="outline">Nonaktif</Badge>{/if}
              </span>
            </TableCell>
            <TableCell class="text-muted-foreground">{s.teacher.name}</TableCell>
            <TableCell class="text-right"><EditLink href="/admin/jadwal/{s.id}" /></TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </div>
{/if}
