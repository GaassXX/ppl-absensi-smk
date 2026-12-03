import { CalendarX2, PartyPopper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatLeaveRange } from "@/components/attendance/leave-badge";

export const EVENT_TYPE_LABEL = { LIBUR: "Libur", KEGIATAN: "Kegiatan" } as const;

/** `classes` kosong berarti berlaku untuk semua kelas. */
type CalendarEvent = { id: number; name: string; type: "LIBUR" | "KEGIATAN"; dateFrom: Date; dateTo: Date; classes: { class: { name: string } }[] };

/** MD-07: hari libur dan kegiatan sekolah dalam periode, agar riwayat tidak terlihat kosong tanpa keterangan. */
export function CalendarEventList({ events, title = "Kalender sekolah" }: { events: CalendarEvent[]; title?: string }) {
  if (events.length === 0) return null;
  return (
    <section className="flex flex-col gap-2" data-testid="calendar-events">
      <h2 className="font-semibold">{title}</h2>
      <ul className="flex flex-col gap-2">
        {events.map((e) => {
          const Icon = e.type === "LIBUR" ? CalendarX2 : PartyPopper;
          return (
            <li key={e.id} className="surface flex items-center gap-3 p-3 text-sm">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground" aria-hidden>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {EVENT_TYPE_LABEL[e.type]}: {e.name}
                </p>
                <p className="text-muted-foreground">
                  {formatLeaveRange(e.dateFrom, e.dateTo)}
                  {e.classes.length > 0 && ` · ${e.classes.map((c) => c.class.name).join(", ")}`}
                </p>
              </div>
              {e.type === "LIBUR" && <Badge variant="secondary">Tanpa KBM</Badge>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
