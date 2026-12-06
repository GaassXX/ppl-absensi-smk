<script lang="ts">
  // Logo lengkap: tanda merek dan nama aplikasi.
  import { cn } from "#lib/utils.js";
  import BrandMark from "./brand-mark.svelte";

  let { subtitle = "SMK Putra Perdana", class: className }: { subtitle?: string; class?: string } = $props();
</script>

<div class={cn("flex min-w-0 items-center gap-2.5", className)}>
  <BrandMark />
  <div class="min-w-0 leading-tight">
    <p class="truncate font-bold">Absensi Digital</p>
    <p class="truncate text-xs text-muted-foreground">{subtitle}</p>
  </div>
</div>
