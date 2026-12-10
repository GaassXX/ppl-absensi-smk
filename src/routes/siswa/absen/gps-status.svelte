<script lang="ts">
  // Indikator status GPS di atas kamera scan: siswa langsung tahu apakah lokasinya siap sebelum memindai QR.
  // Hanya memantau (watchPosition); posisi yang dikirim ke server tetap diambil baru saat absen.
  import { onMount } from "svelte";
  import CircleCheck from "@lucide/svelte/icons/circle-check";
  import LoaderCircle from "@lucide/svelte/icons/loader-circle";
  import MapPinOff from "@lucide/svelte/icons/map-pin-off";
  import { watchPosition, type GpsIssue } from "#lib/client/geolocation.js";
  import { cn } from "#lib/utils.js";

  let { maxAccuracyM }: { maxAccuracyM: number } = $props();

  type State =
    | { kind: "searching" }
    | { kind: "ready"; accuracy: number }
    | { kind: "weak"; accuracy: number }
    | { kind: "issue"; issue: GpsIssue };

  let state = $state<State>({ kind: "searching" });

  const ISSUE_TEXT: Record<GpsIssue, string> = {
    denied: "Izin lokasi ditolak. Izinkan lokasi untuk situs ini di pengaturan browser.",
    unavailable: "GPS mati. Aktifkan lokasi di HP Anda.",
    timeout: "Lokasi belum terbaca. Pindah ke dekat jendela atau tempat terbuka.",
    insecure: "Lokasi hanya bisa dibaca lewat HTTPS. Buka aplikasi lewat alamat https://.",
    unknown: "Lokasi tidak terbaca. Pastikan GPS di HP aktif.",
  };

  onMount(() =>
    watchPosition(
      (p) =>
        (state = p.accuracy <= maxAccuracyM ? { kind: "ready", accuracy: p.accuracy } : { kind: "weak", accuracy: p.accuracy }),
      (issue) => (state = { kind: "issue", issue }),
    ),
  );

  const bad = $derived(state.kind === "weak" || state.kind === "issue");
</script>

<div
  class={cn(
    "flex items-start gap-2 rounded-xl border px-3 py-2 text-sm font-medium",
    state.kind === "searching" && "border-warning/40 bg-warning/10 text-[color-mix(in_oklch,var(--warning),black_30%)]",
    state.kind === "ready" && "border-success/30 bg-success/10 text-success",
    bad && "border-destructive/30 bg-destructive/5 text-destructive",
  )}
  role="status"
  data-testid="gps-status"
  data-state={state.kind}
>
  {#if state.kind === "searching"}
    <LoaderCircle class="mt-0.5 size-4 shrink-0 animate-spin" aria-hidden="true" />
    <span>Mencari lokasi GPS...</span>
  {:else if state.kind === "ready"}
    <CircleCheck class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <span>GPS aktif · Akurasi ±{Math.round(state.accuracy)} m</span>
  {:else if state.kind === "weak"}
    <MapPinOff class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <span>Akurasi GPS kurang (±{Math.round(state.accuracy)} m, maks. {maxAccuracyM} m). Pindah ke tempat terbuka.</span>
  {:else}
    <MapPinOff class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <span>{ISSUE_TEXT[state.issue]}</span>
  {/if}
</div>
