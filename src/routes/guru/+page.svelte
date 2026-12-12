<script lang="ts">
  import CalendarX2 from "@lucide/svelte/icons/calendar-x-2";
  import FileText from "@lucide/svelte/icons/file-text";
  import PartyPopper from "@lucide/svelte/icons/party-popper";
  import QrCode from "@lucide/svelte/icons/qr-code";
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import LeaveNote from "#lib/components/attendance/leave-note.svelte";
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import ProgressBar from "#lib/components/attendance/progress-bar.svelte";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const emptyClass = "rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground";
</script>

{#snippet hours(start: string, end: string)}
  <div
    class="row-span-2 flex w-14 flex-col items-center justify-center rounded-lg bg-muted py-1.5 text-sm leading-tight tabular-nums"
  >
    <span class="font-semibold">{start}</span>
    <span class="text-muted-foreground">{end}</span>
  </div>
{/snippet}

{#snippet sessionBadge(session: { open: boolean } | null)}
  {#if session?.open}
    <LiveBadge label="Sesi aktif" />
  {:else if session}
    <Badge variant="secondary">Sesi selesai</Badge>
  {/if}
{/snippet}

{#snippet showSession(session: { id: number; open: boolean })}
  <a href="/guru/sesi/{session.id}" class={buttonVariants()}>
    <QrCode aria-hidden="true" />
    Tampilkan QR dan daftar hadir
  </a>
{/snippet}

{#snippet rosterLink(session: { id: number; open: boolean } | null)}
  {#if session && !session.open}
    <a href="/guru/sesi/{session.id}" class={buttonVariants({ variant: "outline" })}>Lihat daftar hadir</a>
  {/if}
{/snippet}

{#if data.activeSessions > 0}<AutoRefresh seconds={10} />{/if}
<div class="flex flex-col gap-6">
  <section class="relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg shadow-primary/20">
    <div class="bg-dots pointer-events-none absolute inset-0" aria-hidden="true"></div>
    <div
      class="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-white/10 blur-2xl"
      aria-hidden="true"
    ></div>
    <div class="relative">
      <p class="text-sm text-primary-foreground/75">{data.date}</p>
      <h1 class="mt-1 text-2xl font-bold">Halo, {data.user.name}</h1>
      <!-- Hanya jika ada jadwal atau sesi aktif. Jadwal kosong dan di luar semester sudah dijelaskan di bagian
           "Jadwal hari ini" di bawah, jadi tidak ditulis dua kali. -->
      {#if (data.inSemester && data.todayCount > 0) || data.activeSessions > 0}
        <p class="mt-0.5 text-sm text-primary-foreground/80">
          {[
            data.inSemester && data.todayCount > 0 ? `${data.todayCount} jadwal mengajar hari ini` : "",
            data.activeSessions > 0 ? `${data.activeSessions} sesi aktif` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      {/if}
    </div>
  </section>

  {#if data.pendingLeaves > 0}
    <a href="/guru/izin" class="surface flex items-center gap-3 border-warning/40 bg-warning/5 p-4 text-sm hover:bg-warning/10">
      <FileText
        class="size-5 shrink-0 text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning"
        aria-hidden="true"
      />
      <span><strong>{data.pendingLeaves}</strong> pengajuan izin/sakit dari kelas wali Anda menunggu konfirmasi.</span>
    </a>
  {/if}

  {#if data.events.length > 0}
    <section class="flex flex-col gap-2" aria-label="Kalender sekolah hari ini" data-testid="today-events">
      {#each data.events as e (e.id)}
        {@const Icon = e.type === "LIBUR" ? CalendarX2 : PartyPopper}
        <p class="surface flex items-center gap-3 p-3 text-sm">
          <Icon class="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <strong>{e.type === "LIBUR" ? "Libur" : "Kegiatan"}: {e.name}</strong>
            · {e.classLabel}{e.type === "LIBUR" ? " · sesi pelajaran tidak bisa dibuka" : ""}
          </span>
        </p>
      {/each}
    </section>
  {/if}

  {#if data.myEvents.length > 0}
    <section class="flex flex-col gap-3">
      <h2 class="font-semibold">Kegiatan yang Anda tanggung jawabi</h2>
      <div class="grid gap-3 lg:grid-cols-2">
        {#each data.myEvents as e (e.id)}
          <Card class={e.session?.open ? "ring-2 ring-primary/40" : undefined}>
            <CardHeader class="grid-cols-[auto_1fr] gap-x-3">
              {@render hours(e.start, e.end)}
              <CardTitle class="flex flex-wrap items-center gap-2">
                {e.name}
                {@render sessionBadge(e.session)}
              </CardTitle>
              <CardDescription>
                Peserta: {e.classLabel}{e.ownLocation ? " · lokasi kegiatan sendiri" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent class="flex flex-wrap gap-2">
              {#if e.session?.open}
                {@render showSession(e.session)}
              {:else if !e.closedText}
                <ConfirmActionButton
                  action="?/openEvent"
                  fields={{ eventId: String(e.id) }}
                  label={e.session ? "Buka sesi lagi" : "Buka sesi kegiatan"}
                  variant="default"
                />
              {:else}
                <p class="text-sm text-muted-foreground">{e.closedText}</p>
              {/if}
              {@render rosterLink(e.session)}
            </CardContent>
          </Card>
        {/each}
      </div>
    </section>
  {/if}

  {#if data.daily}
    <!-- D-28: absen harian kelas wali, sebelum jadwal mengajar karena dibuka paling pagi. -->
    <section class="flex flex-col gap-3" aria-labelledby="daily-heading" data-testid="daily-attendance">
      <div>
        <h2 id="daily-heading" class="font-semibold">Absen harian kelas wali</h2>
        <p class="text-sm text-muted-foreground">
          Absen pagi sebelum pelajaran pertama dan absen pulang sebelum siswa pulang. Terlambat jika absen pagi lebih dari
          {data.daily.lateAfterMinutes} menit setelah pukul {data.daily.hours.start}.
        </p>
      </div>
      <div class="grid gap-3 lg:grid-cols-2">
        {#each data.daily.classes as c (c.id)}
          <Card class={c.session?.open ? "ring-2 ring-primary/40" : undefined}>
            <CardHeader class="grid-cols-[auto_1fr] gap-x-3">
              {@render hours(data.daily.hours.start, data.daily.hours.end)}
              <CardTitle class="flex flex-wrap items-center gap-2">
                Absen harian · {c.name}
                {@render sessionBadge(c.session)}
              </CardTitle>
              <CardDescription>Jam masuk {data.daily.hours.start}, jam pulang {data.daily.hours.end}</CardDescription>
            </CardHeader>
            {#if c.stats}
              {@const st = c.stats}
              <CardContent class="text-sm" data-testid="session-stats">
                <div class="flex flex-col gap-2 rounded-lg bg-muted/60 p-3">
                  <div>
                    <span class="font-semibold tabular-nums">
                      {st.present}/{st.totalStudents} hadir
                    </span>{#if st.terlambat > 0}<span
                        class="text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning"
                      >
                        {` (${st.terlambat} terlambat)`}
                      </span>{/if}<span class="ml-2 text-muted-foreground">· {st.sudahSelesai}/{st.present} absen pulang</span>
                  </div>
                  <LeaveNote session={st} class="text-sm" />
                  <ProgressBar value={st.pct} class="bg-background" />
                </div>
              </CardContent>
            {/if}
            <CardContent class="flex flex-wrap gap-2">
              {#if c.session?.open}
                {@render showSession(c.session)}
              {:else if !c.closedText}
                <ConfirmActionButton
                  action="?/openDaily"
                  fields={{ classId: String(c.id) }}
                  label={c.session ? "Buka absen harian lagi" : "Buka absen harian"}
                  variant="default"
                />
              {:else}
                <p class="text-sm text-muted-foreground">{c.closedText}</p>
              {/if}
              {@render rosterLink(c.session)}
            </CardContent>
          </Card>
        {/each}
      </div>
    </section>
  {/if}

  <section class="flex flex-col gap-3">
    <h2 class="font-semibold">Jadwal hari ini</h2>
    {#if !data.semester}
      <p class={emptyClass}>Belum ada semester yang diatur. Hubungi Admin TU.</p>
    {:else if !data.inSemester}
      <p class={emptyClass} data-testid="outside-semester">{data.semester.outsideText}</p>
    {:else if data.today.length === 0}
      <p class={emptyClass}>Tidak ada jadwal mengajar hari ini.</p>
    {/if}
    {#if data.today.length > 0}
      <!-- Dua kolom di layar laptop supaya semua jadwal hari ini cepat terlihat. -->
      <div class="grid gap-3 lg:grid-cols-2">
        {#each data.today as s (s.id)}
          <Card class={s.session?.open ? "ring-2 ring-primary/40" : undefined}>
            <CardHeader class="grid-cols-[auto_1fr] gap-x-3">
              {@render hours(s.start, s.end)}
              <CardTitle class="flex flex-wrap items-center gap-2">
                {s.title}
                {@render sessionBadge(s.session)}
              </CardTitle>
              <CardDescription>{s.minutes} menit pelajaran</CardDescription>
            </CardHeader>
            {#if s.stats}
              {@const st = s.stats}
              <CardContent class="text-sm" data-testid="session-stats">
                <div class="flex flex-col gap-2 rounded-lg bg-muted/60 p-3">
                  <!-- Tanpa spasi di antara span (sama dengan versi React); jaraknya dari ml-2. -->
                  <div>
                    <span class="font-semibold tabular-nums">
                      {st.present}/{st.totalStudents} hadir
                    </span>{#if st.terlambat > 0}<span
                        class="text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning"
                      >
                        {` (${st.terlambat} terlambat)`}
                      </span>{/if}<span class="ml-2 text-muted-foreground">
                      · {st.sudahSelesai}/{st.present} absen selesai
                    </span>{#if st.tidakSelesai > 0}<span class="ml-2 font-medium text-destructive">
                        {st.tidakSelesai} tidak absen selesai
                      </span>{/if}
                  </div>
                  <LeaveNote session={st} class="text-sm" />
                  {#if st.homeroomNote}
                    <p class="text-sm text-muted-foreground" data-testid="homeroom-note">{st.homeroomNote}</p>
                  {/if}
                  <ProgressBar value={st.pct} class="bg-background" />
                </div>
              </CardContent>
            {/if}
            <CardContent class="flex flex-wrap gap-2">
              {#if s.session?.open}
                {@render showSession(s.session)}
              {:else if s.holidayName}
                <p class="text-sm text-muted-foreground">Libur: {s.holidayName}. Sesi pelajaran tidak dibuka.</p>
              {:else if !s.closedText}
                <ConfirmActionButton
                  action="?/open"
                  fields={{ scheduleId: String(s.id) }}
                  label={s.session ? "Buka sesi lagi" : "Buka sesi absensi"}
                  variant="default"
                />
              {:else}
                <p class="text-sm text-muted-foreground">{s.closedText}</p>
              {/if}
              {@render rosterLink(s.session)}
            </CardContent>
          </Card>
        {/each}
      </div>
    {/if}
  </section>

  <section class="flex flex-col gap-2">
    <div>
      <h2 class="font-semibold">Jadwal mengajar minggu ini</h2>
      {#if data.semester}
        <p class="block text-sm text-muted-foreground">{data.semester.label}</p>
      {/if}
    </div>
    {#if data.weekly.length === 0}
      <p class="text-sm text-muted-foreground">Belum ada jadwal. Hubungi Admin TU.</p>
    {/if}
    <!-- Di HP hari dan jam di baris pertama, pelajaran di baris kedua, supaya semua baris tersusun sama walaupun nama
         pelajarannya berbeda panjang. -->
    <ul class="surface divide-y text-sm">
      {#each data.weekly as s (s.id)}
        <li
          class="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 {s.isToday
            ? 'bg-accent/40'
            : ''}"
        >
          <span class="tabular-nums"><span class="inline-block w-16 font-semibold">{s.day}</span> {s.time}</span>
          <span class="text-muted-foreground">{s.title}</span>
        </li>
      {/each}
    </ul>
  </section>
</div>
