<script lang="ts">
  // Tanda merek aplikasi: logo SMK Putra Perdana Indonesia.
  import { cn } from "#lib/utils.js";

  let { class: className }: { class?: string } = $props();
</script>

<img
  src="/logo-sekolah.png"
  alt=""
  aria-hidden="true"
  width="36"
  height="44"
  class={cn("size-9 shrink-0 object-contain", className)}
/>
