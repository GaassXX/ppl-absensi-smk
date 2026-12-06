<script lang="ts">
  // Beranda orang tua: riwayat kehadiran anak (src/app/orang-tua/page.tsx).
  import PeriodFilter from "#lib/components/attendance/period-filter.svelte";
  import StudentHistory from "#lib/components/attendance/student-history.svelte";
  import Avatar from "#lib/components/avatar.svelte";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if !data.child}
  <div class="flex flex-col gap-2">
    <h1 class="text-2xl font-bold">Halo, {data.user.name}</h1>
    <p class="text-sm text-muted-foreground">
      Akun Anda belum terhubung dengan data siswa. Hubungi Admin TU sekolah untuk menghubungkan akun ke anak Anda.
    </p>
  </div>
{:else}
  {@const child = data.child}
  <div class="flex flex-col gap-5">
    <div>
      <h1 class="text-2xl font-bold">Halo, {data.user.name}</h1>
      <p class="text-sm text-muted-foreground">Riwayat kehadiran anak Anda.</p>
    </div>

    {#if data.children.length > 1}
      <nav class="flex flex-wrap gap-2" aria-label="Pilih anak">
        {#each data.children as c (c.id)}
          <a
            href="/orang-tua?anak={c.id}&dari={data.from}&sampai={data.to}"
            aria-current={c.id === child.id ? "page" : undefined}
            class={cn(
              "inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              c.id === child.id
                ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                : "bg-card hover:bg-muted",
            )}
          >
            {c.name}
          </a>
        {/each}
      </nav>
    {/if}

    <div class="surface flex items-center gap-3 p-4">
      <Avatar name={child.name} class="size-11 text-sm" />
      <div class="min-w-0">
        <h2 class="truncate font-semibold" data-testid="child-name">{child.name}</h2>
        <p class="text-sm text-muted-foreground">{child.classText}</p>
      </div>
    </div>

    <PeriodFilter from={data.from} to={data.to} hidden={{ anak: String(child.id) }} />
    <StudentHistory report={child.history} />
  </div>
{/if}
