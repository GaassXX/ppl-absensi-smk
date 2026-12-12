<script lang="ts">
  // PU-07: siswa yang tidak absen karena izin, ditampilkan terpisah dari "x/y hadir" supaya tidak terbaca
  // seolah-olah tidak hadir. Hanya angka yang lebih dari nol yang ditampilkan (dari today-overview.tsx).
  import { cn } from "#lib/utils.js";

  let {
    session,
    class: className,
  }: { session: { izin: number; dispensasi: number; pkl: number; menungguIzin: number }; class?: string } = $props();

  const parts = $derived(
    [
      session.izin > 0 && `${session.izin} izin/sakit`,
      session.dispensasi > 0 && `${session.dispensasi} dispensasi`,
      session.pkl > 0 && `${session.pkl} PKL`,
      session.menungguIzin > 0 && `${session.menungguIzin} izin menunggu`,
    ].filter(Boolean),
  );
</script>

{#if parts.length > 0}
  <span class={cn("text-sm text-muted-foreground tabular-nums", className)} data-testid="leave-note">{parts.join(" · ")}</span>
{/if}
