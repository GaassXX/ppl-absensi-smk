<script lang="ts">
  // Logo lengkap: tanda merek dan nama aplikasi.
  import { cn } from "#lib/utils.js";
  import BrandMark from "./brand-mark.svelte";

  let {
    subtitle = "SMK Putra Perdana",
    compact = false,
    class: className,
  }: {
    subtitle?: string;
    /** Di layar sangat sempit (di bawah 400 px, misalnya HP 360 px) hanya ikon yang tampil, supaya nama pengguna di
     *  sebelahnya tidak terpotong. Tulisannya tetap dibaca pembaca layar. */
    compact?: boolean;
    class?: string;
  } = $props();
</script>

<div class={cn("flex min-w-0 items-center gap-2.5", className)}>
  <BrandMark />
  <div class={cn("min-w-0 leading-tight", compact && "max-[25rem]:sr-only")}>
    <p class="truncate font-bold">Absensi Digital</p>
    <p class="truncate text-xs text-muted-foreground">{subtitle}</p>
  </div>
</div>
