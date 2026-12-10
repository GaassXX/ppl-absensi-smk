<script lang="ts">
  // Kamera pemindai QR (html5-qrcode), dari qr-scanner.tsx. Memanggil onScan untuk setiap teks yang terbaca.
  // Library-nya dimuat dengan import dinamis di dalam onMount: hanya di browser, tidak pernah saat render di server,
  // dan tidak ikut membebani halaman lain.
  import { onMount } from "svelte";
  import type { Html5Qrcode } from "html5-qrcode";
  import GpsStatus from "./gps-status.svelte";

  const ELEMENT_ID = "qr-reader";

  let { onScan, maxAccuracyM }: { onScan: (text: string) => void; maxAccuracyM: number } = $props();

  let error = $state<string | null>(null);
  /** `true` selama kamera belum menampilkan gambar. */
  let starting = $state(true);

  onMount(() => {
    let stopped = false;
    let scanner: Html5Qrcode | undefined;

    (async () => {
      if (!window.isSecureContext || !navigator.mediaDevices) {
        error = "Kamera hanya bisa dipakai lewat HTTPS. Buka aplikasi lewat alamat https://.";
        starting = false;
        return;
      }
      const { Html5Qrcode } = await import("html5-qrcode");
      if (stopped) return;
      scanner = new Html5Qrcode(ELEMENT_ID, { verbose: false });
      try {
        // Tanpa `qrbox`: seluruh gambar dipindai dan pustaka tidak menggambar bingkai gelapnya sendiri (bingkai sudut
        // di bawah hanya panduan). `aspectRatio: 1` meminta gambar persegi, sama dengan kotak kamera.
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, aspectRatio: 1 },
          (text) => onScan(text),
          () => {},
        );
        starting = false;
      } catch {
        starting = false;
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
  <GpsStatus {maxAccuracyM} />
  <div class="scanner relative aspect-square w-full overflow-hidden rounded-2xl bg-black shadow-sm ring-1 ring-border">
    <div id={ELEMENT_ID} class="size-full"></div>
    {#if starting}
      <p class="absolute inset-0 flex items-center justify-center text-sm text-white/70">Membuka kamera...</p>
    {/if}
    <!-- Bingkai sudut sebagai panduan arah scan; tidak menangkap sentuhan. -->
    <div class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <div class="relative size-3/5">
        <span class="absolute top-0 left-0 size-8 rounded-tl-xl border-t-[3px] border-l-[3px] border-white"></span>
        <span class="absolute top-0 right-0 size-8 rounded-tr-xl border-t-[3px] border-r-[3px] border-white"></span>
        <span class="absolute bottom-0 left-0 size-8 rounded-bl-xl border-b-[3px] border-l-[3px] border-white"></span>
        <span class="absolute right-0 bottom-0 size-8 rounded-br-xl border-r-[3px] border-b-[3px] border-white"></span>
      </div>
    </div>
  </div>
  {#if error}
    <p role="alert" class="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>
  {/if}
</div>

<style>
  /* html5-qrcode memberi kotaknya garis tepi abu-abu dan video dengan tinggi sendiri, sehingga muncul area kosong di
     bawah gambar. Video dipaksa mengisi penuh kotak persegi (terpotong, bukan terjepit). */
  .scanner :global(#qr-reader) {
    border: 0 !important;
    padding: 0 !important;
  }
  .scanner :global(video) {
    display: block;
    width: 100% !important;
    height: 100% !important;
    object-fit: cover;
  }
  .scanner :global(#qr-shaded-region) {
    display: none !important;
  }
</style>
