<script lang="ts">
  // Dashboard Admin TU (src/app/admin/page.tsx).
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import Award from "@lucide/svelte/icons/award";
  import BookOpenCheck from "@lucide/svelte/icons/book-open-check";
  import CalendarDays from "@lucide/svelte/icons/calendar-days";
  import CircleCheck from "@lucide/svelte/icons/circle-check";
  import ClipboardList from "@lucide/svelte/icons/clipboard-list";
  import Clock3 from "@lucide/svelte/icons/clock-3";
  import FileText from "@lucide/svelte/icons/file-text";
  import GraduationCap from "@lucide/svelte/icons/graduation-cap";
  import HeartPulse from "@lucide/svelte/icons/heart-pulse";
  import LogOut from "@lucide/svelte/icons/log-out";
  import MapPin from "@lucide/svelte/icons/map-pin";
  import Radio from "@lucide/svelte/icons/radio";
  import TimerOff from "@lucide/svelte/icons/timer-off";
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import SessionsTable from "#lib/components/attendance/sessions-table.svelte";
  import StatTile, { TONE_CHIP } from "#lib/components/attendance/stat-tile.svelte";
  import PageHeader from "#lib/components/page-header.svelte";
  import { cn } from "#lib/utils.js";
  import SetupChecklistCard from "./setup-checklist-card.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const t = $derived(data.totals);
  const c = $derived(data.counts);
  const masterData = $derived([
    { label: "Siswa aktif", value: c.students, href: "/admin/siswa", icon: GraduationCap, tone: "primary" },
    { label: "Guru aktif", value: c.teachers, href: "/admin/guru", icon: BookOpenCheck, tone: "info" },
    { label: "Jadwal semester ini", value: c.schedules, href: "/admin/jadwal", icon: CalendarDays, tone: "success" },
    { label: "Lokasi aktif", value: c.locations, href: "/admin/lokasi", icon: MapPin, tone: "neutral" },
    {
      label: "Izin menunggu",
      value: c.pendingLeaves,
      href: "/admin/izin",
      icon: FileText,
      tone: c.pendingLeaves > 0 ? "warning" : "neutral",
    },
  ] as const);
</script>

<div class="flex flex-col gap-6">
  <AutoRefresh seconds={10} />
  <PageHeader title="Halo, {data.user.name}" description="{data.dateText} · data diperbarui otomatis setiap 10 detik" />
  {#if data.checklist}
    <SetupChecklistCard checklist={data.checklist} />
  {/if}

  <section class="flex flex-col gap-3" aria-labelledby="today-heading">
    <div class="flex items-baseline justify-between gap-2">
      <h2 id="today-heading" class="text-lg font-semibold">Kehadiran hari ini</h2>
      {#if t.activeSessions > 0}
        <span class="text-sm text-muted-foreground">{t.activeSessions} sesi sedang berjalan</span>
      {/if}
    </div>
    <div class="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="today-stats">
      <StatTile label="Sesi aktif" value={t.activeSessions} icon={Radio} tone="primary" />
      <StatTile label="Sesi hari ini" value={t.sessions} icon={ClipboardList} tone="neutral" />
      <StatTile label="Hadir" value={t.hadir} icon={CircleCheck} tone="success" />
      <StatTile label="Terlambat" value={t.terlambat} icon={Clock3} tone="warning" />
      <StatTile label="Izin/Sakit" value={t.izin} icon={HeartPulse} tone="info" />
      <StatTile label="Dispensasi" value={t.dispensasi} icon={Award} tone="info" />
      <StatTile label="Sudah absen selesai" value={t.sudahSelesai} icon={LogOut} tone="info" />
      <StatTile label="Tidak absen selesai" value={t.tidakSelesai} icon={TimerOff} tone="danger" />
    </div>
    <p class="text-sm text-muted-foreground">
      Angka dijumlahkan per sesi: siswa yang izin seharian terhitung di setiap sesi kelasnya hari ini. Izin yang belum
      dikonfirmasi tampil sebagai "izin menunggu" di tabel dan di kartu Izin menunggu.
    </p>
    <SessionsTable sessions={data.sessions} hrefFor={(id) => `/admin/sesi/${id}`} />
  </section>

  <section class="flex flex-col gap-3" aria-labelledby="master-heading">
    <h2 id="master-heading" class="text-lg font-semibold">Data master</h2>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      {#each masterData as m (m.href)}
        <a
          href={m.href}
          class="group surface flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span class={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONE_CHIP[m.tone])} aria-hidden="true">
            <m.icon class="size-5" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm text-muted-foreground">{m.label}</span>
            <span class="text-2xl font-bold tabular-nums">{m.value}</span>
          </span>
          <ArrowUpRight
            class="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          />
        </a>
      {/each}
    </div>
  </section>
</div>
