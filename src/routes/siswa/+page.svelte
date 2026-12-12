<script lang="ts">
  import CalendarX2 from "@lucide/svelte/icons/calendar-x-2";
  import PartyPopper from "@lucide/svelte/icons/party-popper";
  import QrCode from "@lucide/svelte/icons/qr-code";
  import type { RosterStatus } from "#lib/attendance/report-rules.js";
  import AttendanceBadge from "#lib/components/attendance/attendance-badge.svelte";
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import { cn } from "#lib/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  type OnTime = (typeof data.schedules)[number]["onTime"];
</script>

{#snippet hours(start: string, end: string)}
  <div
    class="row-span-2 flex w-14 flex-col items-center justify-center rounded-lg bg-muted py-1.5 text-sm leading-tight tabular-nums"
  >
    <span class="font-semibold">{start}</span>
    <span class="text-muted-foreground">{end}</span>
  </div>
{/snippet}

{#snippet statusBadge(status: RosterStatus, open: boolean, ended: boolean)}
  {#if status !== "BELUM"}
    <AttendanceBadge {status} />
  {:else if open}
    <LiveBadge label="Sesi dibuka, silakan absen" />
  {:else if ended}
    <AttendanceBadge status="BELUM" ended />
  {/if}
{/snippet}

<!-- PU-04: jam batas tepat waktu (OnTimeNote di aplikasi lama). -->
{#snippet onTimeNote(note: OnTime)}
  {#if note?.kind === "hint"}
    <CardContent class="text-sm">
      <p class="rounded-lg bg-warning/10 px-3 py-2" data-testid="on-time-hint">
        Absen paling lambat pukul <strong class="tabular-nums">{note.until}</strong> agar tidak terlambat.
      </p>
    </CardContent>
  {:else if note?.kind === "late"}
    <CardContent class="text-sm text-muted-foreground">
      <p class="rounded-lg bg-warning/10 px-3 py-2" data-testid="on-time-hint">
        Anda absen masuk pukul <span class="tabular-nums">{note.checkIn}</span>, lewat dari batas tepat waktu
        <strong class="tabular-nums">{note.until}</strong> ({note.lateAfterMinutes} menit setelah {note.lateFromOpened
          ? "sesi dibuka"
          : note.startName} pukul
        <span class="tabular-nums">{note.lateFrom}</span>).
      </p>
    </CardContent>
  {/if}
{/snippet}

<div class="flex flex-col gap-6">
  <section class="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg shadow-primary/20">
    <div class="bg-dots pointer-events-none absolute inset-0" aria-hidden="true"></div>
    <div
      class="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-white/10 blur-2xl"
      aria-hidden="true"
    ></div>
    <div class="relative flex flex-col gap-4">
      <div>
        <p class="text-sm text-primary-foreground/75">{data.date}</p>
        <h1 class="mt-1 text-2xl font-bold">Halo, {data.user.name}</h1>
        <p class="mt-0.5 text-sm text-primary-foreground/80">
          {data.className ? `Kelas ${data.className}` : "Belum terdaftar di kelas"}
        </p>
      </div>
      <a
        href="/siswa/absen"
        class={cn(buttonVariants({ size: "lg" }), "h-14 bg-white text-base text-primary shadow-md hover:bg-white/90")}
      >
        <QrCode aria-hidden="true" class="size-5" />
        Scan QR untuk absen
      </a>
    </div>
  </section>

  {#if data.events.length > 0}
    <section class="flex flex-col gap-2" aria-label="Kalender sekolah hari ini" data-testid="today-events">
      {#each data.events as e (e.id)}
        {@const Icon = e.type === "LIBUR" ? CalendarX2 : PartyPopper}
        <p class="surface flex items-center gap-3 p-3 text-sm">
          <Icon class="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <strong>{e.type === "LIBUR" ? "Libur" : "Kegiatan"}: {e.name}</strong>{e.type === "LIBUR"
              ? " · tidak ada pelajaran untuk kelas Anda hari ini."
              : e.hasTeacher
                ? " · kehadiran dicatat lewat QR dari guru penanggung jawab."
                : ""}
          </span>
        </p>
      {/each}
    </section>
  {/if}

  {#if data.leave}
    <p class="surface border-info/40 bg-info/5 p-3 text-sm" data-testid="today-leave">
      {#if data.leave.status === "APPROVED"}
        Hari ini Anda tercatat <strong>{data.leave.label}</strong>. Pelajaran yang tidak Anda hadiri tidak dihitung alpa.
      {:else}
        Pengajuan <strong>{data.leave.label.toLowerCase()}</strong> untuk hari ini masih menunggu konfirmasi wali kelas. Jika ditolak,
        pelajaran yang tidak Anda hadiri dihitung alpa.
      {/if}
    </p>
  {/if}

  {#if data.daily}
    {@const d = data.daily}
    <!-- D-28: absen harian dari wali kelas, di atas pelajaran karena dilakukan paling pagi dan paling akhir. -->
    <section class="flex flex-col gap-3" data-testid="daily-attendance">
      <h2 class="font-semibold">Absen harian</h2>
      <Card size="sm" class={d.open && d.status === "BELUM" ? "ring-2 ring-primary/40" : undefined}>
        <CardHeader class="grid-cols-[auto_1fr] gap-x-3">
          {@render hours(d.hours.start, d.hours.end)}
          <CardTitle class="flex flex-wrap items-center justify-between gap-2">
            Absen pagi dan pulang
            {@render statusBadge(d.status, d.open, true)}
          </CardTitle>
          <CardDescription>Wali kelas: {d.teacherName}</CardDescription>
        </CardHeader>
        {#if d.checkout}
          <CardContent class="text-sm text-muted-foreground">
            <p class="rounded-lg bg-muted/60 px-3 py-2" data-testid="daily-checkout">{d.checkout}</p>
          </CardContent>
        {/if}
        {@render onTimeNote(d.onTime)}
      </Card>
    </section>
  {/if}

  {#if data.eventSessions.length > 0}
    <section class="flex flex-col gap-3">
      <h2 class="font-semibold">Kegiatan hari ini</h2>
      {#each data.eventSessions as s (s.id)}
        <Card size="sm" class={s.open && s.status === "BELUM" ? "ring-2 ring-primary/40" : undefined}>
          <CardHeader class="grid-cols-[auto_1fr] gap-x-3">
            {@render hours(s.hours.start, s.hours.end)}
            <CardTitle class="flex flex-wrap items-center justify-between gap-2">
              {s.name}
              {@render statusBadge(s.status, s.open, true)}
            </CardTitle>
            <CardDescription>Penanggung jawab: {s.teacherName}</CardDescription>
          </CardHeader>
          {@render onTimeNote(s.onTime)}
        </Card>
      {/each}
    </section>
  {/if}

  <section class="flex flex-col gap-3">
    <h2 class="font-semibold">Pelajaran hari ini</h2>
    {#if data.holidayName && data.schedules.length > 0}
      <Badge variant="secondary">Libur: {data.holidayName}</Badge>
    {/if}
    {#if data.schedules.length === 0}
      <p class="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        {data.className
          ? "Tidak ada jadwal pelajaran hari ini."
          : "Anda belum terdaftar di kelas mana pun. Hubungi Admin TU atau wali kelas."}
      </p>
    {/if}
    {#each data.schedules as s (s.id)}
      <Card size="sm" class={s.open && s.status === "BELUM" ? "ring-2 ring-primary/40" : undefined}>
        <CardHeader class="grid-cols-[auto_1fr] gap-x-3">
          {@render hours(s.start, s.end)}
          <CardTitle class="flex flex-wrap items-center justify-between gap-2">
            {s.subject}
            {@render statusBadge(s.status, s.open, s.hasSession)}
          </CardTitle>
          <CardDescription>{s.teacherName}</CardDescription>
        </CardHeader>
        {#if s.checkout}
          <CardContent class="text-sm text-muted-foreground">
            <p class="rounded-lg bg-muted/60 px-3 py-2" data-testid="lesson-checkout">{s.checkout}</p>
          </CardContent>
        {/if}
        {@render onTimeNote(s.onTime)}
      </Card>
    {/each}
  </section>
</div>
