<script lang="ts">
  // Kartu "Persiapan tahun ajaran" di dashboard admin (I4-10), dari src/app/admin/setup-checklist-card.tsx.
  // Secara bawaan ringkas: judul, progres, dan tautan ke langkah berikutnya. Daftar 7 langkah dibuka lewat "Lihat rincian".
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import Check from "@lucide/svelte/icons/check";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import type { SetupChecklist } from "#lib/server/queries/setup-checklist.js";
  import { cn } from "#lib/utils.js";

  let { checklist }: { checklist: SetupChecklist } = $props();

  let open = $state(false);

  const total = $derived(checklist.steps.length);
  const done = $derived(checklist.steps.filter((s) => s.done).length);
  const next = $derived(checklist.steps.findIndex((s) => !s.done));
  const nextStep = $derived(next >= 0 ? checklist.steps[next] : null);
</script>

<section class="surface flex flex-col gap-3 p-4 sm:p-5" aria-labelledby="setup-heading" data-testid="setup-checklist">
  <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
    <div class="min-w-0 flex-1 basis-64">
      <h2 id="setup-heading" class="text-base font-semibold sm:text-lg">Persiapan tahun ajaran {checklist.yearName}</h2>
      {#if checklist.upcoming}
        <p class="text-sm text-muted-foreground">Tahun ajaran baru segera dimulai.</p>
      {/if}
      <div class="mt-2 flex items-center gap-3">
        <div class="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div class="h-full rounded-full bg-primary transition-all" style:width="{(done / total) * 100}%"></div>
        </div>
        <p class="shrink-0 text-xs font-medium text-muted-foreground tabular-nums" data-testid="setup-progress">
          {done} dari {total} selesai
        </p>
      </div>
      {#if nextStep}
        <a
          href={nextStep.href}
          class="mt-2 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          data-testid="setup-next"
        >
          Lanjutkan: {nextStep.cta}
          <ArrowRight class="size-4" aria-hidden="true" />
        </a>
      {/if}
    </div>
    <button
      type="button"
      class={buttonVariants({ variant: "outline", size: "sm" })}
      aria-expanded={open}
      aria-controls="setup-steps"
      onclick={() => (open = !open)}
    >
      Lihat rincian
      <ChevronDown class={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
    </button>
  </div>

  {#if open}
    <ol id="setup-steps" class="flex flex-col divide-y border-t">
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
            <a href={step.href} class={buttonVariants({ variant: i === next ? "default" : "outline", size: "sm" })}>
              {step.cta}
            </a>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
</section>
