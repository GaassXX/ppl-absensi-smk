<script lang="ts">
  // Batang persentase kehadiran (dari today-overview.tsx).
  import { cn } from "#lib/utils.js";

  let { value, class: className }: { value: number; class?: string } = $props();
</script>

<div class={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)} aria-hidden="true">
  <div class="h-full rounded-full bg-primary transition-[width]" style:width="{value}%"></div>
</div>
