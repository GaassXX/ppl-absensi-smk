<script lang="ts">
  // Tanda merek aplikasi: ikon QR di kotak biru.
  import ScanQrCode from "@lucide/svelte/icons/scan-qr-code";
  import { cn } from "#lib/utils.js";

  let { class: className }: { class?: string } = $props();
</script>

<span
  class={cn(
    "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30",
    className,
  )}
  aria-hidden="true"
>
  <ScanQrCode class="size-5" />
</span>
