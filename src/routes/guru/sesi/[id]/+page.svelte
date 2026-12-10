<script lang="ts">
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import RosterView from "#lib/components/attendance/roster-view.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // Di layar laptop atau proyektor, QR dan daftar hadir tampil berdampingan supaya guru bisa melihat siapa yang
  // sudah absen tanpa menggulir layar. Di HP tetap satu kolom.
  const showQr = $derived(data.open && data.qrImage);
</script>

{#if data.open}<AutoRefresh seconds={10} />{/if}
<div
  class={[
    "flex flex-col gap-6",
    showQr && "lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]",
  ]}
>
  <div class="lg:col-span-2">
    <BackLink href={data.navActive} label={data.open ? "Beranda" : "Riwayat sesi"} />
    <h1 class="flex flex-wrap items-center gap-2 text-2xl font-bold">
      {data.heading}
      {#if data.open}<LiveBadge />{:else}<Badge variant="secondary">Berakhir</Badge>{/if}
    </h1>
    <p class="text-sm text-muted-foreground">
      {data.date} · {data.hours.start}-{data.hours.end} · dibuka {data.openedAt} · tepat waktu sampai {data.onTimeUntil}{data.isEvent
        ? " · sesi kegiatan (tidak masuk rekap pelajaran)"
        : ""}
    </p>
  </div>

  {#if showQr}
    <!-- Di laptop, ukuran QR mengikuti tinggi layar supaya QR dan jam penting terlihat tanpa menggulir. -->
    <section class="surface flex flex-col items-center gap-4 p-5 lg:sticky lg:top-24">
      <div class="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-border">
        <img
          src={data.qrImage}
          alt="QR Code absensi sesi ini"
          class="aspect-square w-full max-w-sm lg:max-w-[max(14rem,calc(100svh-26rem))]"
          data-testid="session-qr"
        />
      </div>
      <div class="grid w-full max-w-md grid-cols-2 gap-2 text-center text-sm">
        <div class="col-span-2 rounded-lg bg-warning/10 p-2.5" data-testid="on-time-until">
          <p class="text-sm text-muted-foreground">Tepat waktu (Hadir)</p>
          <p class="font-semibold tabular-nums">sampai {data.onTimeUntil}</p>
        </div>
        <div class="rounded-lg bg-success/10 p-2.5">
          <p class="text-sm text-muted-foreground">Absen masuk</p>
          <p class="font-semibold text-success tabular-nums">sampai {data.times.end}</p>
        </div>
        <div class="rounded-lg bg-info/10 p-2.5">
          <p class="text-sm text-muted-foreground">Absen selesai</p>
          <p class="font-semibold text-info tabular-nums">{data.times.checkoutOpensAt}-{data.times.checkoutClosesAt}</p>
        </div>
      </div>
      <!-- Di laptop penjelasan ini turun ke bawah tombol Tutup sesi, supaya QR dan jam penting muat satu layar. -->
      <p class="max-w-md text-center text-sm text-muted-foreground lg:order-last">
        Minta siswa scan QR ini dari menu <strong>Absen</strong> untuk absen masuk (sampai {data.times.end}). Siswa yang absen
        masuk setelah pukul <strong>{data.onTimeUntil}</strong> ({data.lateAfterMinutes} menit setelah sesi dibuka pukul
        {data.openedAt}) tercatat Terlambat. Tampilkan QR lagi mulai pukul <strong>{data.times.checkoutOpensAt}</strong> untuk
        <strong>absen selesai</strong> (sampai {data.times.checkoutClosesAt}).
      </p>
      <ConfirmActionButton
        action="?/close"
        label="Tutup sesi"
        confirmLabel="Tutup sesi sekarang? Siswa tidak bisa absen lagi."
        variant="destructive"
      />
    </section>
  {/if}

  <RosterView
    roster={data.roster}
    open={data.open}
    className={data.className}
    checkoutOpensAt={data.times.checkoutOpensAt}
    showClass={data.showClass}
    manual={data.manual}
  />
</div>
