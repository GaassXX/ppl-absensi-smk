<script lang="ts">
  // Memuat ulang data halaman secara berkala selama tab terlihat (polling, NFR-05), dari auto-refresh.tsx.
  // `router.refresh()` Next.js diganti `refreshAll()`: semua `load` halaman dijalankan lagi tanpa memuat
  // ulang halaman, jadi isian yang sedang diketik (misalnya alasan absen manual) tidak hilang.
  // `invalidateAll()` yang biasa dipakai untuk ini sudah deprecated di SvelteKit 3.5.
  import { refreshAll } from "$app/navigation";

  let { seconds = 10 }: { seconds?: number } = $props();

  $effect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refreshAll();
    }, seconds * 1000);
    return () => clearInterval(id);
  });
</script>
