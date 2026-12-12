<script lang="ts" module>
  import type { SessionOverview } from "#lib/server/attendance/dashboard.js";

  /** Satu baris tabel. Jam dibuka sudah berupa teks dari server, karena zona waktu sekolah hanya ada di server. */
  export type SessionRow = Omit<SessionOverview, "openedAt" | "expiresAt"> & { openedText: string };
</script>

<script lang="ts">
  // Tabel sesi hari ini di dashboard admin (SessionsTable di today-overview.tsx).
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "#lib/components/ui/table/index.js";
  import LeaveNote from "./leave-note.svelte";
  import LiveBadge from "./live-badge.svelte";
  import ProgressBar from "./progress-bar.svelte";

  let { sessions, hrefFor }: { sessions: SessionRow[]; hrefFor: (id: number) => string } = $props();
</script>

<div class="surface overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Pelajaran</TableHead>
        <TableHead>Guru</TableHead>
        <TableHead>Dibuka</TableHead>
        <TableHead>Kehadiran</TableHead>
        <TableHead>Absen selesai</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {#if sessions.length === 0}
        <TableRow>
          <TableCell colspan={5} class="py-8 text-center text-muted-foreground">Belum ada sesi absensi hari ini.</TableCell>
        </TableRow>
      {/if}
      {#each sessions as s (s.id)}
        {@const present = s.hadir + s.terlambat}
        {@const pct = s.totalStudents ? Math.round((present / s.totalStudents) * 100) : 0}
        <TableRow>
          <TableCell>
            <div class="flex items-center gap-2">
              <a href={hrefFor(s.id)} class="font-semibold underline-offset-4 hover:text-primary hover:underline">
                {s.subject} · {s.className}
              </a>
              {#if s.kind === "KEGIATAN"}<Badge variant="info">Kegiatan</Badge>{/if}
              {#if s.open}<LiveBadge />{:else}<Badge variant="secondary">Selesai</Badge>{/if}
            </div>
          </TableCell>
          <TableCell class="text-muted-foreground">{s.teacherName}</TableCell>
          <TableCell class="tabular-nums">{s.openedText}</TableCell>
          <TableCell>
            <div class="flex min-w-36 flex-col gap-1">
              <span class="tabular-nums">
                {present}/{s.totalStudents} hadir{s.terlambat > 0 ? ` (${s.terlambat} terlambat)` : ""}
              </span>
              <LeaveNote session={s} />
              <ProgressBar value={pct} />
            </div>
          </TableCell>
          <TableCell class="text-sm">
            <span class="block tabular-nums">{s.sudahSelesai}/{present}</span>
            {#if s.tidakSelesai > 0}
              <span class="block font-medium text-destructive">{s.tidakSelesai} tidak absen selesai</span>
            {/if}
          </TableCell>
        </TableRow>
      {/each}
    </TableBody>
  </Table>
</div>
