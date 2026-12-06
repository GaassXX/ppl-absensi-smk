<script lang="ts">
  // MD-07: hari libur dan kegiatan sekolah dalam periode, agar riwayat tidak terlihat kosong tanpa keterangan
  // (calendar-event-list.tsx).
  import CalendarX2 from "@lucide/svelte/icons/calendar-x-2";
  import PartyPopper from "@lucide/svelte/icons/party-popper";
  import { EVENT_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
  import { Badge } from "#lib/components/ui/badge/index.js";

  /** `classes` kosong berarti berlaku untuk semua kelas. */
  type CalendarEvent = {
    id: number;
    name: string;
    type: "LIBUR" | "KEGIATAN";
    dateFrom: Date;
    dateTo: Date;
    classes: { class: { name: string } }[];
  };

  let { events, title = "Kalender sekolah" }: { events: CalendarEvent[]; title?: string } = $props();

  /** "3 Des 2026 - 5 Des 2026 · X RPL 1, X RPL 2"; tanpa daftar kelas jika berlaku untuk semua kelas. */
  const meta = (e: CalendarEvent) =>
    formatLeaveRange(e.dateFrom, e.dateTo) + (e.classes.length > 0 ? ` · ${e.classes.map((c) => c.class.name).join(", ")}` : "");
</script>

{#if events.length > 0}
  <section class="flex flex-col gap-2" data-testid="calendar-events">
    <h2 class="font-semibold">{title}</h2>
    <ul class="flex flex-col gap-2">
      {#each events as e (e.id)}
        {@const Icon = e.type === "LIBUR" ? CalendarX2 : PartyPopper}
        <li class="surface flex items-center gap-3 p-3 text-sm">
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
            aria-hidden="true"
          >
            <Icon class="size-4" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="font-medium">{EVENT_TYPE_LABEL[e.type]}: {e.name}</p>
            <p class="text-muted-foreground">{meta(e)}</p>
          </div>
          {#if e.type === "LIBUR"}<Badge variant="secondary">Tanpa KBM</Badge>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
