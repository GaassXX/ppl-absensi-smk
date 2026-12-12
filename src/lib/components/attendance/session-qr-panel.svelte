<script lang="ts">
  // QR sesi yang sedang berjalan beserta jam pentingnya. Dipakai layar sesi guru dan, untuk absen harian (D-28), layar
  // sesi Admin TU. `children`: tombol di bawah QR, misalnya Tutup sesi.
  import type { Snippet } from "svelte";
  import { refreshAll } from "$app/navigation";
  import type { SessionPageData } from "#lib/server/attendance/session-page.js";
  import type { SessionQr } from "#lib/server/attendance/session-qr.js";

  let { data, qr, children }: { data: SessionPageData; qr: SessionQr; children?: Snippet } = $props();

  // I4-21: QR berganti setiap 30 detik. Data halaman dimuat ulang tepat saat QR berganti, dan sisa waktunya
  // dihitung dari jawaban server, supaya jam laptop yang tidak tepat tidak berpengaruh.
  let secondsLeft = $state<number | null>(null);
  $effect(() => {
    const msLeft = qr.msLeft;
    const changesAt = Date.now() + msLeft;
    const tick = () => (secondsLeft = Math.ceil((changesAt - Date.now()) / 1000));
    tick();
    const interval = setInterval(tick, 1000);
    // Jika gagal (misalnya internet putus), QR baru tetap diambil oleh AutoRefresh setiap 10 detik.
    const timeout = setTimeout(() => void refreshAll(), msLeft + 300);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  });
  /** QR di layar sudah tidak diterima lagi: belum berhasil diperbarui lebih dari 10 detik. */
  const qrStale = $derived(secondsLeft !== null && secondsLeft < -10);
  const checkoutName = $derived(data.isDaily ? "absen pulang" : "absen selesai");
</script>

<!-- Di laptop, ukuran QR mengikuti tinggi layar supaya QR dan jam penting terlihat tanpa menggulir. -->
<section class="surface flex flex-col items-center gap-4 p-5 lg:sticky lg:top-24">
  <div class="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-border">
    <img
      src={qr.image}
      alt="QR Code absensi sesi ini"
      class={["aspect-square w-full max-w-sm lg:max-w-[max(14rem,calc(100svh-26rem))]", qrStale && "opacity-30"]}
      data-testid="session-qr"
    />
  </div>
  {#if qrStale}
    <p class="rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-center text-sm text-destructive" role="alert">
      QR belum diperbarui dan tidak bisa dipakai. Periksa koneksi internet perangkat ini.
    </p>
  {:else}
    <p class="text-sm text-muted-foreground tabular-nums" data-testid="qr-countdown">
      QR berganti setiap {qr.periodSeconds} detik{secondsLeft !== null ? ` · ${Math.max(secondsLeft, 0)} detik lagi` : ""}
    </p>
  {/if}
  <div class="grid w-full max-w-md grid-cols-2 gap-2 text-center text-sm">
    <div class="col-span-2 rounded-lg bg-warning/10 p-2.5" data-testid="on-time-until">
      <p class="text-sm text-muted-foreground">Tepat waktu (Hadir)</p>
      <p class="font-semibold tabular-nums">sampai {data.onTimeUntil}</p>
    </div>
    <div class="rounded-lg bg-success/10 p-2.5">
      <p class="text-sm text-muted-foreground">{data.isDaily ? "Absen pagi" : "Absen masuk"}</p>
      <p class="font-semibold text-success tabular-nums">sampai {data.times.end}</p>
    </div>
    <div class="rounded-lg bg-info/10 p-2.5">
      <p class="text-sm text-muted-foreground">{data.isDaily ? "Absen pulang" : "Absen selesai"}</p>
      <p class="font-semibold text-info tabular-nums">{data.times.checkoutOpensAt}-{data.times.checkoutClosesAt}</p>
    </div>
  </div>
  <!-- Di laptop penjelasan ini turun ke bawah tombol, supaya QR dan jam penting muat satu layar. -->
  <p class="max-w-md text-center text-sm text-muted-foreground lg:order-last">
    Minta siswa scan QR ini langsung dari layar, lewat menu <strong>Absen</strong>, untuk
    {data.isDaily ? "absen pagi" : "absen masuk"} (sampai {data.times.end}). Foto QR tidak bisa dipakai setelah QR berganti. Siswa
    yang {data.isDaily ? "absen pagi" : "absen masuk"} setelah pukul
    <strong>{data.onTimeUntil}</strong>
    ({data.lateAfterMinutes} menit setelah {data.lateFromOpened
      ? "sesi dibuka"
      : data.isDaily
        ? "jam masuk"
        : "pelajaran dimulai"}
    pukul
    {data.lateFrom}) tercatat Terlambat. Tampilkan QR lagi mulai pukul <strong>{data.times.checkoutOpensAt}</strong> untuk
    <strong>{checkoutName}</strong> (sampai {data.times.checkoutClosesAt}).
  </p>
  {@render children?.()}
</section>
