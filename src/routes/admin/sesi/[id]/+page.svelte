<script lang="ts">
  import AutoRefresh from "#lib/components/attendance/auto-refresh.svelte";
  import RosterView from "#lib/components/attendance/roster-view.svelte";
  import { BackLink } from "#lib/components/data-list/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

{#if data.open}<AutoRefresh seconds={10} />{/if}
<BackLink href={data.eventId ? `/admin/kalender/${data.eventId}` : "/admin"} label={data.eventId ? "Kegiatan" : "Dashboard"} />
<PageHeader
  title={data.heading}
  description="{data.teacherName} · {data.date} · {data.hours.start}-{data.hours
    .end} · dibuka {data.openedAt} · tepat waktu sampai {data.onTimeUntil} · {data.open ? 'aktif' : 'berakhir'}"
/>
<RosterView
  roster={data.roster}
  open={data.open}
  className={data.className}
  checkoutOpensAt={data.times.checkoutOpensAt}
  showClass={data.showClass}
  manual={data.manual}
/>
