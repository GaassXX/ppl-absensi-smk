<script lang="ts">
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import RosterView from "#lib/components/attendance/roster-view.svelte";
  import SessionQrPanel from "#lib/components/attendance/session-qr-panel.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if data.open}<AutoRefresh seconds={10} />{/if}
<BackLink
  href={data.eventId ? `/admin/kalender/${data.eventId}` : data.isDaily ? "/admin/harian" : "/admin"}
  label={data.eventId ? "Kegiatan" : data.isDaily ? "Absen harian" : "Dashboard"}
/>
<PageHeader
  title={data.heading}
  description="{data.teacherName} · {data.date} · {data.hours.start}-{data.hours
    .end} · dibuka {data.openedAt} · tepat waktu sampai {data.onTimeUntil} · {data.open ? 'aktif' : 'berakhir'}"
/>
<!-- D-28: absen harian yang dibuka Admin TU sebagai cadangan, jadi QR-nya tampil di sini juga. -->
<div
  class={[
    "flex flex-col gap-6",
    data.qr && "lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]",
  ]}
>
  {#if data.qr}<SessionQrPanel {data} qr={data.qr} />{/if}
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
