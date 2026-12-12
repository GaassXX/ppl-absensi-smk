<script lang="ts">
  // D-28: absen harian semua kelas hari ini. Admin TU memantau dan membukanya sebagai cadangan wali kelas.
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import LeaveNote from "#lib/components/attendance/leave-note.svelte";
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const anyOpen = $derived(data.classes.some((c) => c.session?.open));
  const opened = $derived(data.classes.filter((c) => c.session).length);
</script>

{#if anyOpen}<AutoRefresh seconds={10} />{/if}
<PageHeader
  title="Absen Harian"
  description="{data.date} · jam masuk {data.hours.start}, jam pulang {data.hours
    .end}. Dibuka wali kelas; Admin TU bisa membukanya jika wali kelas berhalangan."
/>

<p class="mb-3 text-sm text-muted-foreground" data-testid="daily-count">
  {opened} dari {data.classes.length} kelas sudah membuka absen harian hari ini. Jam masuk dan jam pulang diatur di
  <a href="/admin/pengaturan" class="font-medium text-primary underline-offset-4 hover:underline">Pengaturan</a>.
</p>

<div class="surface overflow-x-auto">
  <!-- Di HP setiap kelas menjadi kartu, supaya tombol Buka tidak tersembunyi di kanan. -->
  <Table class="table-stack">
    <TableHeader>
      <TableRow>
        <TableHead>Kelas</TableHead>
        <TableHead>Kehadiran</TableHead>
        <TableHead>Absen pulang</TableHead>
        <TableHead>Aksi</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if data.classes.length === 0}
        <TableRow>
          <TableCell colspan={4} class="py-8 text-center text-muted-foreground">
            Belum ada kelas di tahun ajaran berjalan.
          </TableCell>
        </TableRow>
      {/if}
      {#each data.classes as c (c.id)}
        <TableRow data-testid="daily-row">
          <TableCell>
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold">{c.name}</span>
              {#if c.session?.open}<LiveBadge />{:else if c.session}<Badge variant="secondary">Selesai</Badge>{:else}<Badge
                  variant="outline"
                >
                  Belum dibuka
                </Badge>{/if}
            </div>
            <span class="block text-sm text-muted-foreground">Wali kelas: {c.homeroomName ?? "belum diatur"}</span>
          </TableCell>
          <TableCell>
            {#if c.stats}
              <span class="tabular-nums">
                {c.stats.present}/{c.stats.total} hadir{c.stats.terlambat > 0 ? ` (${c.stats.terlambat} terlambat)` : ""}
              </span>
              <LeaveNote session={c.stats} class="block" />
            {:else}
              <span class="text-muted-foreground">-</span>
            {/if}
          </TableCell>
          <TableCell class="tabular-nums">{c.stats ? `${c.stats.pulang}/${c.stats.present}` : "-"}</TableCell>
          <TableCell class="max-md:pt-1">
            <div class="flex flex-wrap items-center gap-2">
              {#if c.session}
                <a
                  href="/admin/sesi/{c.session.id}"
                  class="font-medium text-primary underline-offset-4 hover:underline"
                  aria-label="Lihat daftar hadir harian {c.name}"
                >
                  Lihat daftar hadir
                </a>
              {/if}
              {#if !c.session?.open}
                {#if !c.homeroomName}
                  <span class="text-sm text-muted-foreground">Atur wali kelas dulu di menu Kelas.</span>
                {:else if c.closedText}
                  <span class="max-w-64 text-sm whitespace-normal text-muted-foreground">{c.closedText}</span>
                {:else}
                  <ConfirmActionButton
                    action="?/open"
                    fields={{ classId: String(c.id) }}
                    label={c.session ? "Buka lagi" : "Buka"}
                    confirmLabel="Buka absen harian {c.name} atas nama wali kelasnya?"
                  />
                {/if}
              {/if}
            </div>
          </TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
