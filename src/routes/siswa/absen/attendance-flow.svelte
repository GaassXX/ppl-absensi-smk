<script lang="ts">
  // Alur absen siswa (dari attendance-flow.tsx): pindai QR (atau buka link QR), ambil lokasi GPS, kirim ke server,
  // lalu tampilkan hasilnya. Semua keputusan diambil di server (attendance.server.ts).
  //
  // Server Action lama dipanggil langsung dengan objek JSON. Di SvelteKit, action `kirim` di +page.server.ts
  // dikirim dengan `fetch` lalu hasilnya dibaca dengan `deserialize`, cara yang dijelaskan dokumentasi form
  // actions untuk kiriman tanpa elemen <form>. Pemeriksaan asal kiriman (CSRF) tetap berlaku.
  import { onMount, untrack } from "svelte";
  import { applyAction, deserialize } from "$app/forms";
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import CircleCheck from "@lucide/svelte/icons/circle-check";
  import Clock from "@lucide/svelte/icons/clock";
  import LoaderCircle from "@lucide/svelte/icons/loader-circle";
  import MapPin from "@lucide/svelte/icons/map-pin";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import WifiOff from "@lucide/svelte/icons/wifi-off";
  import { extractToken } from "#lib/attendance/rules.js";
  import { getPosition, type Position } from "#lib/client/geolocation.js";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
  import type { AttendanceResult } from "./attendance.server.js";
  import QrScanner from "./qr-scanner.svelte";
  import StatusCard from "./status-card.svelte";

  type Mode = "auto" | "checkout";
  type Flow =
    | { step: "scan"; note?: string }
    | { step: "link_rejected"; message: string }
    | { step: "locating"; token: string }
    | { step: "submitting"; token: string }
    | { step: "result"; token: string; position: Position; result: AttendanceResult }
    | { step: "location_error"; token: string; message: string }
    | { step: "network_error"; token: string; position: Position; mode: Mode };

  /** Posisi yang lebih tua dari ini diambil ulang sebelum dikirim. */
  const POSITION_MAX_AGE_MS = 2 * 60 * 1000;

  let {
    initialToken,
    initialNote,
    maxAccuracyM,
  }: {
    initialToken: string | null;
    /** Alasan link QR ditolak saat halaman dimuat (QR sudah berganti atau palsu), sebelum meminta lokasi. */
    initialNote: string | null;
    maxAccuracyM: number;
  } = $props();

  let flow = $state<Flow>(
    untrack(() => {
      if (initialNote) return { step: "link_rejected", message: initialNote };
      const token = initialToken ? extractToken(initialToken) : null;
      return token ? { step: "locating", token } : { step: "scan" };
    }),
  );
  /** Mencegah kiriman ganda (misalnya QR terbaca berkali-kali). Bukan state tampilan. */
  let busy = false;
  /**
   * I4-21: lokasi dari kiriman yang ditolak karena QR sudah berganti. Dipakai lagi saat siswa memindai QR baru,
   * supaya tidak perlu menunggu GPS lagi. Bukan state tampilan.
   */
  let positionForRescan: Position | undefined;

  /**
   * Mengirim ke action `kirim`. `null` jika server mengarahkan ke halaman lain (misalnya sesi login habis).
   * Melempar error jika gagal terkirim atau server error, supaya bisa dicoba lagi.
   */
  async function post(token: string, mode: Mode, position: Position): Promise<AttendanceResult | null> {
    const response = await fetch("/siswa/absen?/kirim", {
      method: "POST",
      headers: { accept: "application/json", "x-sveltekit-action": "true" },
      body: new URLSearchParams({
        token,
        mode,
        latitude: String(position.latitude),
        longitude: String(position.longitude),
        accuracy: String(position.accuracy),
      }),
    });
    const result = deserialize<AttendanceResult, undefined>(await response.text());
    if (result.type === "success" && result.data) return result.data;
    if (result.type === "redirect") {
      // Misalnya sesi login sudah habis: ikuti arahan server, seperti yang dilakukan `use:enhance`.
      await applyAction(result);
      return null;
    }
    throw new Error(`Absensi gagal diproses (${result.type}).`);
  }

  async function send(token: string, mode: Mode, reuse?: Position) {
    if (busy) return;
    busy = true;
    try {
      let position = reuse && Date.now() - reuse.takenAt < POSITION_MAX_AGE_MS ? reuse : undefined;
      if (!position) {
        flow = { step: "locating", token };
        try {
          position = await getPosition();
        } catch (e) {
          flow = { step: "location_error", token, message: (e as Error).message };
          return;
        }
      }
      flow = { step: "submitting", token };
      try {
        const result = await post(token, mode, position);
        if (!result) return;
        positionForRescan = result.kind === "error" && result.code === "QR_EXPIRED" ? position : undefined;
        flow = { step: "result", token, position, result };
        // Hapus token dari alamat agar refresh halaman tidak mengirim ulang. `shallow`: hanya alamatnya yang
        // diganti, halaman tidak dimuat ulang (pengganti history.replaceState).
        if (page.url.search) await goto(resolve("/siswa/absen"), { shallow: true, replace: true });
      } catch {
        // Gagal terkirim (koneksi putus/server tidak terjangkau): simpan posisi agar bisa dicoba ulang (NFR-04).
        flow = { step: "network_error", token, position, mode };
      }
    } finally {
      busy = false;
    }
  }

  // Dibuka dari link QR (aplikasi kamera HP): langsung ambil lokasi dan kirim.
  onMount(() => {
    if (flow.step === "locating") void send(flow.token, "auto");
  });

  function onScan(text: string) {
    const token = extractToken(text);
    if (!token) {
      flow = { step: "scan", note: "QR Code ini bukan QR absensi. Pindai QR yang ditampilkan guru." };
      return;
    }
    const reuse = positionForRescan;
    positionForRescan = undefined;
    void send(token, "auto", reuse);
  }

  // Antrean kirim ulang (NFR-04): saat koneksi kembali, absensi yang gagal langsung dikirim lagi.
  $effect(() => {
    if (flow.step !== "network_error") return;
    const { token, mode, position } = flow;
    const retry = () => void send(token, mode, position);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  });

  const scanAgain = () => (flow = { step: "scan" });

  /** D-28: absen harian memakai "absen pagi" untuk absen masuk. */
  const checkInName = (checkoutName: string) => (checkoutName === "absen pulang" ? "absen pagi" : "absen masuk");
  const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
</script>

{#snippet home()}
  <a href="/siswa" class={buttonVariants({ variant: "outline" })}>Kembali ke beranda</a>
{/snippet}

{#snippet checkoutReminder(at: string, name: string)}
  <p class="rounded-xl bg-accent/60 p-3 text-accent-foreground">
    Jangan lupa <strong>{name}</strong> mulai pukul <strong>{at}</strong> dengan scan QR di layar guru. Siswa yang tidak {name}
    akan ditandai di laporan.
  </p>
{/snippet}

<div class="flex flex-col gap-4" aria-live="polite">
  {#if flow.step === "scan"}
    <p class="text-sm text-muted-foreground">Arahkan kamera ke QR Code yang ditampilkan guru di kelas.</p>
    {#if flow.note}
      <p class="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{flow.note}</p>
    {/if}
    <QrScanner {onScan} {maxAccuracyM} />
  {:else if flow.step === "locating" || flow.step === "submitting"}
    <StatusCard icon={LoaderCircle} spin title={flow.step === "locating" ? "Mencari lokasi Anda..." : "Mengirim absensi..."}>
      {#if flow.step === "locating"}<p>Izinkan akses lokasi jika diminta. Proses ini bisa memakan waktu beberapa detik.</p>{/if}
    </StatusCard>
  {:else if flow.step === "location_error"}
    {@const { token, message } = flow}
    <StatusCard icon={MapPin} title="Lokasi tidak terbaca" tone="error">
      <p>{message}</p>
      <div class="flex flex-wrap justify-center gap-2">
        <Button onclick={() => send(token, "auto")}>Coba lagi</Button>
        <Button variant="outline" onclick={scanAgain}>Scan ulang</Button>
      </div>
    </StatusCard>
  {:else if flow.step === "network_error"}
    {@const { token, mode, position } = flow}
    <StatusCard icon={WifiOff} title="Absensi gagal terkirim" tone="error">
      <p>
        Koneksi internet terputus atau server tidak bisa dihubungi. Absensi Anda <strong>belum</strong> tercatat. Biarkan halaman ini
        terbuka: absensi dikirim ulang otomatis saat koneksi kembali, atau tekan Coba lagi.
      </p>
      <div class="flex flex-wrap justify-center gap-2">
        <Button onclick={() => send(token, mode, position)}>Coba lagi</Button>
      </div>
    </StatusCard>
  {:else if flow.step === "link_rejected"}
    <StatusCard icon={TriangleAlert} title="Absensi ditolak" tone="error">
      <p>{flow.message}</p>
      <div class="flex flex-wrap justify-center gap-2">
        <Button onclick={scanAgain}>Scan ulang</Button>
        {@render home()}
      </div>
    </StatusCard>
  {:else if flow.step === "result"}
    {@const { token, position, result: r } = flow}
    {#if r.kind === "checked_in"}
      <StatusCard
        icon={CircleCheck}
        title={`${capitalize(checkInName(r.checkoutName))} berhasil${r.status === "HADIR" ? "" : " (Terlambat)"}`}
        tone={r.status === "HADIR" ? "success" : "warning"}
      >
        <p>
          {r.subject}, tercatat pukul <strong>{r.time}</strong>. Status:
          <strong>{r.status === "HADIR" ? "Hadir" : "Terlambat"}</strong>.
          {#if r.status === "TERLAMBAT"}
            Batas tepat waktu sesi ini pukul <strong>{r.onTimeUntil}</strong>.
          {/if}
        </p>
        {@render checkoutReminder(r.checkoutOpensAt, r.checkoutName)}
        <div class="flex flex-wrap justify-center gap-2">{@render home()}</div>
      </StatusCard>
    {:else if r.kind === "already_checked_in"}
      <StatusCard icon={CircleCheck} title="Anda sudah tercatat hadir" tone="success">
        <p>{r.subject}, {checkInName(r.checkoutName)} pukul <strong>{r.time}</strong>.</p>
        {@render checkoutReminder(r.checkoutOpensAt, r.checkoutName)}
        <div class="flex flex-wrap justify-center gap-2">{@render home()}</div>
      </StatusCard>
    {:else if r.kind === "checkout_not_yet"}
      <StatusCard icon={Clock} title="Belum waktunya {r.checkoutName}">
        <p>
          {r.subject}, {checkInName(r.checkoutName)} pukul <strong>{r.checkInTime}</strong>. Ini bisa dilakukan mulai pukul
          <strong>{r.checkoutOpensAt}</strong>. Scan QR di layar guru lagi pada jam tersebut.
        </p>
        <div class="flex flex-wrap justify-center gap-2">{@render home()}</div>
      </StatusCard>
    {:else if r.kind === "confirm_checkout"}
      <StatusCard icon={CircleCheck} title={r.checkoutName === "absen pulang" ? "Absen pulang" : "Absen selesai pelajaran"}>
        <p>
          {r.subject}, {checkInName(r.checkoutName)} pukul <strong>{r.checkInTime}</strong>. Lakukan {r.checkoutName} sekarang?
        </p>
        <div class="flex flex-wrap justify-center gap-2">
          <Button onclick={() => send(r.confirmToken, "checkout", position)}>Ya, {r.checkoutName}</Button>
          {@render home()}
        </div>
      </StatusCard>
    {:else if r.kind === "checked_out"}
      <StatusCard
        icon={CircleCheck}
        title={r.checkoutName === "absen pulang" ? "Absen pulang berhasil" : "Absen selesai berhasil"}
        tone="success"
      >
        <p>{r.subject}, tercatat pukul <strong>{r.time}</strong>.</p>
        <div class="flex flex-wrap justify-center gap-2">{@render home()}</div>
      </StatusCard>
    {:else}
      <StatusCard icon={TriangleAlert} title="Absensi ditolak" tone="error">
        <p>{r.message}</p>
        <div class="flex flex-wrap justify-center gap-2">
          {#if r.retry === "location"}<Button onclick={() => send(token, "auto")}>Coba lagi</Button>{/if}
          {#if r.retry === "scan"}<Button onclick={scanAgain}>Scan ulang</Button>{/if}
          {@render home()}
        </div>
      </StatusCard>
    {/if}
  {/if}
</div>
