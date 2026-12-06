<script lang="ts">
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<div class="flex flex-col gap-4">
  <h1 class="text-2xl font-bold">Riwayat sesi</h1>
  {#if data.sessions.length === 0}
    <p class="text-sm text-muted-foreground">Belum pernah membuka sesi absensi.</p>
  {/if}
  <ul class="flex flex-col gap-2">
    {#each data.sessions as s (s.id)}
      <li>
        <a href="/guru/sesi/{s.id}" class="surface flex flex-col gap-1 p-4 hover:bg-muted/50">
          <span class="flex flex-wrap items-center gap-2 font-medium">
            {s.heading}
            {#if s.open}<LiveBadge />{/if}
          </span>
          <span class="text-sm text-muted-foreground">{s.date}, {s.time} · {s.attendanceCount} siswa absen</span>
        </a>
      </li>
    {/each}
  </ul>
</div>
