<script lang="ts">
  // Kamera pemindai QR (html5-qrcode), dari qr-scanner.tsx. Memanggil onScan untuk setiap teks yang terbaca.
  // Library-nya dimuat dengan import dinamis di dalam onMount: hanya di browser, tidak pernah saat render di server,
  // dan tidak ikut membebani halaman lain.
  import { onMount } from "svelte";
  import type { Html5Qrcode } from "html5-qrcode";

  const ELEMENT_ID = "qr-reader";

  let { onScan }: { onScan: (text: string) => void } = $props();

  let error = $state<string | null>(null);

  onMount(() => {
    let stopped = false;
    let scanner: Html5Qrcode | undefined;

    (async () => {
      if (!window.isSecureContext || !navigator.mediaDevices) {
        error = "Kamera hanya bisa dipakai lewat HTTPS. Buka aplikasi lewat alamat https://.";
        return;
      }
      const { Html5Qrcode } = await import("html5-qrcode");
      if (stopped) return;
      scanner = new Html5Qrcode(ELEMENT_ID, { verbose: false });
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => onScan(text),
          () => {},
        );
      } catch {
        if (!stopped) {
          error =
            "Kamera tidak bisa dibuka. Izinkan akses kamera untuk situs ini di pengaturan browser, atau pindai QR memakai aplikasi kamera HP.";
        }
      }
    })();

    return () => {
      stopped = true;
      if (scanner?.isScanning) scanner.stop().catch(() => {});
    };
  });
</script>

<!-- Lebar kamera dibatasi: di laptop kotak persegi selebar halaman terlalu tinggi, sehingga pesan error di bawahnya
     tidak terlihat. Di HP tidak berubah karena layarnya lebih sempit dari batas ini. -->
<div class="mx-auto flex w-full max-w-md flex-col gap-3">
  <div class="relative overflow-hidden rounded-2xl bg-muted shadow-sm ring-1 ring-border">
    <div id={ELEMENT_ID} class="aspect-square w-full"></div>
  </div>
  {#if error}
    <p role="alert" class="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>
  {/if}
</div>
