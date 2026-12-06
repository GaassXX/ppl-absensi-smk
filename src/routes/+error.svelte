<script lang="ts">
  // Pengganti src/app/not-found.tsx. Dipakai juga untuk error lain, dengan pesan umum.
  import { page } from "$app/state";
  import SearchX from "@lucide/svelte/icons/search-x";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";

  const notFound = $derived(page.status === 404);
</script>

<main class="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
  <span class="mb-2 flex size-16 items-center justify-center rounded-2xl bg-accent text-primary" aria-hidden="true">
    {#if notFound}<SearchX class="size-8" />{:else}<TriangleAlert class="size-8" />{/if}
  </span>
  <p class="text-sm font-semibold text-primary">{page.status}</p>
  {#if notFound}
    <h1 class="text-2xl font-bold">Halaman tidak ditemukan</h1>
    <p class="max-w-sm text-sm text-muted-foreground">
      Halaman yang Anda buka tidak ada, atau Anda tidak memiliki akses ke data tersebut.
    </p>
  {:else}
    <h1 class="text-2xl font-bold">Terjadi kesalahan</h1>
    <p class="max-w-sm text-sm text-muted-foreground">Coba muat ulang halaman. Jika masih terjadi, hubungi Admin TU.</p>
  {/if}
  <a href="/" class={legacyButtonVariants({ class: "mt-2" })}>Kembali ke beranda</a>
</main>
