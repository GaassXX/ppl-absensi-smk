<script lang="ts">
  import ClipboardList from "@lucide/svelte/icons/clipboard-list";
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import { PagedList } from "#lib/components/data-list/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<div class="flex flex-col gap-4">
  <h1 class="text-2xl font-bold">Riwayat sesi</h1>
  {#if data.sessions.length === 0}
    <div
      class="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-card/50 px-6 py-10 text-center"
    >
      <span class="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
        <ClipboardList class="size-5" />
      </span>
      <p class="text-sm font-medium text-foreground">Belum pernah membuka sesi absensi.</p>
      <p class="text-sm text-muted-foreground">Riwayat sesi absensi yang pernah Anda buka akan muncul di sini.</p>
    </div>
  {:else}
    <!-- D-31: 10 sesi per halaman, terbaru di atas. -->
    <PagedList items={data.sessions} size={10} label="Halaman riwayat sesi">
      {#snippet children(sessions)}
        <ul class="flex flex-col gap-2">
          {#each sessions as s (s.id)}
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
      {/snippet}
    </PagedList>
  {/if}
</div>
