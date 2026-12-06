<script lang="ts">
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import { BackLink, EmptyRow } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import EventForm from "../event-form.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<BackLink href="/admin/kalender" label="Kalender" />
<PageHeader title={data.name} description={data.type === "LIBUR" ? "Hari libur" : "Kegiatan sekolah"} />
<div class="flex flex-col gap-8">
  {#if data.type === "KEGIATAN"}
    <section class="flex flex-col gap-2" aria-labelledby="sessions-heading">
      <h2 id="sessions-heading" class="text-lg font-semibold">Kehadiran kegiatan</h2>
      <p class="text-sm text-muted-foreground">Dicatat terpisah dari rekap pelajaran. Klik sesi untuk melihat daftar hadir.</p>
      <div class="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Dibuka</TableHead>
              <TableHead>Penanggung jawab</TableHead>
              <TableHead>Siswa hadir</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {#if data.sessions.length === 0}<EmptyRow colSpan={4}>Belum ada sesi kegiatan yang dibuka.</EmptyRow>{/if}
            {#each data.sessions as s (s.id)}
              <TableRow>
                <TableCell>
                  <a href="/admin/sesi/{s.id}" class="font-medium underline-offset-4 hover:underline">{s.date}</a>
                  {#if s.open}<LiveBadge />{/if}
                </TableCell>
                <TableCell class="tabular-nums">{s.time}</TableCell>
                <TableCell class="text-muted-foreground">{s.teacherName}</TableCell>
                <TableCell class="tabular-nums">{s.attendanceCount}</TableCell>
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      </div>
    </section>
  {/if}

  {#key data.id}
    <EventForm action="?/update" years={data.years} teacherOptions={data.teacherOptions} today={data.today} event={data.event} />
  {/key}

  {#if data.sessions.length === 0}
    <div class="max-w-xl">
      <ConfirmActionButton
        action="?/delete"
        label="Hapus dari kalender"
        confirmLabel="Hapus entri kalender ini?"
        variant="destructive"
      />
    </div>
  {/if}
</div>
