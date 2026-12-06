<script lang="ts" module>
  export type Tone = "primary" | "success" | "warning" | "danger" | "info" | "neutral";

  /** Warna latar dan ikon per nada, dipakai juga kartu data master di dashboard admin. */
  export const TONE_CHIP: Record<Tone, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/15 text-[color-mix(in_oklch,var(--warning),black_18%)] dark:text-warning",
    danger: "bg-destructive/10 text-destructive",
    info: "bg-info/10 text-info",
    neutral: "bg-muted text-muted-foreground",
  };
</script>

<script lang="ts">
  // Kotak angka ringkasan di dashboard admin (StatTile di today-overview.tsx). Nada "danger" hanya menyala jika
  // nilainya lebih dari nol.
  import type { Component } from "svelte";
  import type { LucideProps } from "@lucide/svelte";
  import { cn } from "#lib/utils.js";

  let {
    label,
    value,
    tone = "neutral",
    icon: Icon,
  }: { label: string; value: number; tone?: Tone; icon?: Component<LucideProps> } = $props();

  const alert = $derived(tone === "danger" && value > 0);
</script>

<div class={cn("surface flex items-start justify-between gap-3 p-4", alert && "border-destructive/40 bg-destructive/5")}>
  <div class="min-w-0">
    <p class="text-sm text-muted-foreground">{label}</p>
    <p class={cn("mt-1 text-3xl font-bold tabular-nums", alert && "text-destructive")}>{value}</p>
  </div>
  {#if Icon}
    <span
      class={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        TONE_CHIP[tone === "danger" && !alert ? "neutral" : tone],
      )}
    >
      <Icon class="size-[1.1rem]" aria-hidden="true" />
    </span>
  {/if}
</div>
