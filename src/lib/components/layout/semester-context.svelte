<script lang="ts">
  // Semester berjalan di header (I4-02, D-09). Teksnya disusun di server (#lib/server/semester-context.ts).
  import CalendarClock from "@lucide/svelte/icons/calendar-clock";
  import type { SemesterContextData } from "#lib/server/semester-context.js";
  import { cn } from "#lib/utils.js";

  let { context, manageHref, class: className }: { context: SemesterContextData; manageHref?: string; class?: string } = $props();

  const style = $derived(
    cn(
      "inline-flex items-center gap-2 text-sm",
      context.warn ? "font-medium text-destructive" : "text-muted-foreground",
      className,
    ),
  );
</script>

{#snippet content()}
  <CalendarClock class="size-4 shrink-0" aria-hidden="true" />
  <span data-testid="semester-context">{context.text}</span>
{/snippet}

{#if context.warn && manageHref}
  <a href={manageHref} class={cn(style, "underline underline-offset-4")}>{@render content()}</a>
{:else}
  <p class={style}>{@render content()}</p>
{/if}
