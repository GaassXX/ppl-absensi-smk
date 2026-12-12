<script lang="ts">
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import LiveBadge from "#lib/components/attendance/live-badge.svelte";
  import RosterView from "#lib/components/attendance/roster-view.svelte";
  import SessionQrPanel from "#lib/components/attendance/session-qr-panel.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import { ConfirmActionButton } from "#lib/components/form/index.js";
  import { Badge } from "#lib/components/ui/badge/index.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // Di layar laptop atau proyektor, QR dan daftar hadir tampil berdampingan supaya guru bisa melihat siapa yang
  // sudah absen tanpa menggulir layar. Di HP tetap satu kolom.
  const qr = $derived(data.open ? data.qr : null);
</script>

{#if data.open}<AutoRefresh seconds={10} />{/if}
<div
  class={[
    "flex flex-col gap-6",
    qr && "lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]",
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
        : data.isDaily
          ? " · absen harian (direkap terpisah dari rekap pelajaran)"
          : ""}
    </p>
  </div>

  {#if qr}
    <SessionQrPanel {data} {qr}>
      <ConfirmActionButton
        action="?/close"
        label="Tutup sesi"
        confirmLabel="Tutup sesi sekarang? Siswa tidak bisa absen lagi."
        variant="destructive"
      />
    </SessionQrPanel>
  {/if}

  <RosterView
    roster={data.roster}
    open={data.open}
    className={data.className}
    checkoutOpensAt={data.times.checkoutOpensAt}
    showClass={data.showClass}
    manual={data.manual}
    daily={data.isDaily}
  />
</div>
