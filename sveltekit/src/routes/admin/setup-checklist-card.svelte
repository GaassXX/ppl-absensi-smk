<script lang="ts">
  // Kartu "Persiapan tahun ajaran" di dashboard admin (I4-10), dari src/app/admin/setup-checklist-card.tsx.
  import Check from "@lucide/svelte/icons/check";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import type { SetupChecklist } from "#lib/server/queries/setup-checklist.js";
  import { cn } from "#lib/utils.js";

  let { checklist }: { checklist: SetupChecklist } = $props();

  const total = $derived(checklist.steps.length);
  const done = $derived(checklist.steps.filter((s) => s.done).length);
  const next = $derived(checklist.steps.findIndex((s) => !s.done));
</script>

<section class="surface flex flex-col gap-4 p-5" aria-labelledby="setup-heading" data-testid="setup-checklist">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div class="min-w-0">
      <h2 id="setup-heading" class="text-lg font-semibold">Persiapan tahun ajaran {checklist.yearName}</h2>
      <p class="text-sm text-muted-foreground">
        {checklist.upcoming ? "Tahun ajaran baru segera dimulai. " : ""}Kerjakan berurutan dari atas. Kartu ini hilang sendiri
        setelah semua langkah selesai.
      </p>
    </div>
    <p class="text-base font-semibold tabular-nums" data-testid="setup-progress">{done} dari {total} selesai</p>
  </div>
  <div class="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
    <div class="h-full rounded-full bg-primary transition-all" style:width="{(done / total) * 100}%"></div>
  </div>
  <ol class="flex flex-col divide-y">
    {#each checklist.steps as step, i (step.key)}
      <li class="flex flex-wrap items-center gap-3 py-3" data-testid="setup-step-{step.key}">
        <span
          class={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            step.done
              ? "bg-success/15 text-success"
              : i === next
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
          )}
          aria-hidden="true"
        >
          {#if step.done}<Check class="size-4" />{:else}{i + 1}{/if}
        </span>
        <div class="min-w-0 flex-1">
          <!-- Label dan teks pembaca layar bersambung tanpa spasi, seperti versi React ("Jurusan: selesai"). -->
          <p class="font-medium">{step.label}<span class="sr-only">{step.done ? ": selesai" : ": belum selesai"}</span></p>
          <p class="text-sm text-muted-foreground">{step.detail}</p>
        </div>
        {#if step.done}
          <a href={step.href} class="text-sm font-medium text-success underline-offset-4 hover:underline">Selesai</a>
        {:else}
          <a href={step.href} class={legacyButtonVariants({ variant: i === next ? "default" : "outline", size: "sm" })}>
            {step.cta}
          </a>
        {/if}
      </li>
    {/each}
  </ol>
</section>
