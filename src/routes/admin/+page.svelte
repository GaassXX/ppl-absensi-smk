<script lang="ts">
  // Dashboard Admin TU (src/app/admin/page.tsx).
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
  import BookOpenCheck from "@lucide/svelte/icons/book-open-check";
  import CalendarDays from "@lucide/svelte/icons/calendar-days";
  import ChevronRight from "@lucide/svelte/icons/chevron-right";
  import CircleCheck from "@lucide/svelte/icons/circle-check";
  import Clock3 from "@lucide/svelte/icons/clock-3";
  import FileText from "@lucide/svelte/icons/file-text";
  import GraduationCap from "@lucide/svelte/icons/graduation-cap";
  import HeartPulse from "@lucide/svelte/icons/heart-pulse";
  import MapPin from "@lucide/svelte/icons/map-pin";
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
    { label: "Jadwal aktif", value: c.schedules, href: "/admin/jadwal", icon: CalendarDays, tone: "success" },
    { label: "Lokasi aktif", value: c.locations, href: "/admin/lokasi", icon: MapPin, tone: "neutral" },
  ] as const);
  const hasPendingLeaves = $derived(c.pendingLeaves > 0);
  const secondaryStats = $derived([
    { label: "Sesi aktif", value: t.activeSessions },
    { label: "Sesi pelajaran hari ini", value: t.sessions },
    ...(t.eventSessions > 0 ? [{ label: "Sesi kegiatan hari ini", value: t.eventSessions }] : []),
    ...(t.dailySessions > 0 ? [{ label: "Absen harian dibuka", value: t.dailySessions }] : []),
    { label: "Dispensasi", value: t.dispensasi },
    ...(t.pkl > 0 ? [{ label: "Sedang PKL", value: t.pkl }] : []),
    { label: "Sudah absen selesai", value: t.sudahSelesai },
  ]);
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
    <!-- Empat angka utama dibuat besar. Angka pelengkap diringkas dalam satu kotak, supaya di HP tabel sesi
         tidak terdorong jauh ke bawah. -->
    <div class="flex flex-col gap-3" data-testid="today-stats">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile label="Hadir" value={t.hadir} icon={CircleCheck} tone="success" />
        <StatTile label="Terlambat" value={t.terlambat} icon={Clock3} tone="warning" />
        <StatTile label="Izin/Sakit" value={t.izin} icon={HeartPulse} tone="info" />
        <StatTile label="Tidak absen selesai" value={t.tidakSelesai} icon={TimerOff} tone="danger" />
        <!-- Antrean izin yang menunggu konfirmasi: kartu yang bisa diklik, beraksen biru jika ada yang menunggu. -->
        <a
          href="/admin/izin"
          class={cn(
            "surface group col-span-2 flex items-start justify-between gap-3 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:col-span-1",
            hasPendingLeaves && "border-primary/50 bg-primary/5 ring-1 ring-primary/20",
          )}
        >
          <span class="min-w-0">
            <span class="block text-sm text-muted-foreground">Izin menunggu</span>
            <span class={cn("mt-1 block text-3xl font-bold tabular-nums", hasPendingLeaves && "text-primary")}>
              {c.pendingLeaves}
            </span>
          </span>
          <span class="flex shrink-0 flex-col items-end justify-between gap-3 self-stretch">
            <span
              class={cn(
                "flex size-9 items-center justify-center rounded-lg",
                hasPendingLeaves ? "bg-primary text-primary-foreground" : TONE_CHIP.neutral,
              )}
              aria-hidden="true"
            >
              <FileText class="size-[1.1rem]" />
            </span>
            <ArrowRight
              class="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </a>
      </div>
      <dl class="surface grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-sm md:grid-cols-4">
        {#each secondaryStats as s (s.label)}
          <div class="flex items-baseline justify-between gap-2 md:justify-start">
            <dt class="text-muted-foreground">{s.label}</dt>
            <dd class="font-semibold tabular-nums">{s.value}</dd>
          </div>
        {/each}
      </dl>
    </div>
    <details class="group text-sm">
      <summary
        class="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"
      >
        <ChevronRight class="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
        Cara angka dihitung
      </summary>
      <p class="surface p-4">
        Angka dijumlahkan per sesi: siswa yang izin seharian terhitung di setiap sesi kelasnya hari ini. Izin yang belum
        dikonfirmasi tampil sebagai "izin menunggu" di tabel dan di kartu Izin menunggu. Sesi kegiatan (misalnya class meeting
        atau upacara) tidak ikut dijumlahkan, sama seperti di laporan, tetapi tetap tampil di tabel dengan tanda Kegiatan.
      </p>
    </details>
    <SessionsTable sessions={data.sessions} hrefFor={(id) => `/admin/sesi/${id}`} />
  </section>

  <section class="flex flex-col gap-3" aria-labelledby="master-heading">
    <h2 id="master-heading" class="text-lg font-semibold">Data master</h2>
    <!-- Di HP: satu daftar bergaris, satu baris per data. Di layar lebar: kartu berjajar. -->
    <div
      class="surface grid divide-y overflow-hidden sm:grid-cols-2 sm:gap-3 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:shadow-none lg:grid-cols-4"
    >
      {#each masterData as m (m.href)}
        <a
          href={m.href}
          class="group flex items-center gap-3 px-4 py-3 transition-all hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset sm:surface sm:p-4 sm:hover:-translate-y-0.5 sm:hover:border-primary/30 sm:hover:bg-card sm:hover:shadow-md"
        >
          <span
            class={cn("flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-10", TONE_CHIP[m.tone])}
            aria-hidden="true"
          >
            <m.icon class="size-5" />
          </span>
          <span class="flex min-w-0 flex-1 items-center justify-between gap-2 sm:block">
            <span class="block truncate text-sm text-muted-foreground">{m.label}</span>
            <span class="text-xl font-bold tabular-nums sm:text-2xl">{m.value}</span>
          </span>
          <ChevronRight class="size-4 text-muted-foreground sm:hidden" aria-hidden="true" />
          <ArrowUpRight
            class="hidden size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:block"
            aria-hidden="true"
          />
        </a>
      {/each}
    </div>
  </section>
</div>
