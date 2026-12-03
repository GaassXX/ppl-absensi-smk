// Kartu "Persiapan tahun ajaran" di dashboard admin (I4-10).
import Link from "next/link";
import { Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { SetupChecklist } from "@/lib/queries/setup-checklist";
import { cn } from "@/lib/utils";

export function SetupChecklistCard({ checklist }: { checklist: SetupChecklist }) {
  const total = checklist.steps.length;
  const done = checklist.steps.filter((s) => s.done).length;
  const next = checklist.steps.findIndex((s) => !s.done);

  return (
    <section className="surface flex flex-col gap-4 p-5" aria-labelledby="setup-heading" data-testid="setup-checklist">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="setup-heading" className="text-lg font-semibold">
            Persiapan tahun ajaran {checklist.yearName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {checklist.upcoming ? "Tahun ajaran baru segera dimulai. " : ""}Kerjakan berurutan dari atas. Kartu ini hilang sendiri setelah semua langkah
            selesai.
          </p>
        </div>
        <p className="text-base font-semibold tabular-nums" data-testid="setup-progress">
          {done} dari {total} selesai
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <ol className="flex flex-col divide-y">
        {checklist.steps.map((step, i) => (
          <li key={step.key} className="flex flex-wrap items-center gap-3 py-3" data-testid={`setup-step-${step.key}`}>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                step.done ? "bg-success/15 text-success" : i === next ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              {step.done ? <Check className="size-4" /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {step.label}
                <span className="sr-only">{step.done ? ": selesai" : ": belum selesai"}</span>
              </p>
              <p className="text-sm text-muted-foreground">{step.detail}</p>
            </div>
            {step.done ? (
              <Link href={step.href} className="text-sm font-medium text-success underline-offset-4 hover:underline">
                Selesai
              </Link>
            ) : (
              <Link href={step.href} className={buttonVariants({ variant: i === next ? "default" : "outline", size: "sm" })}>
                {step.cta}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
