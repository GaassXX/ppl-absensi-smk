<script lang="ts" module>
  // Id pesan terakhir yang sudah tampil. Disimpan di luar komponen, supaya pesan yang sama tidak muncul lagi
  // saat pindah ke layout lain (misalnya dari /admin ke /akun) yang membuat komponen ini dibuat ulang.
  // Satu id cukup: cookie pesan dihapus begitu dibaca, jadi pesan lama tidak pernah datang lagi.
  let lastShownId: string | null = null;
</script>

<script lang="ts">
  // Menampilkan pesan sukses dari setFlash() (#lib/server/flash.ts) setelah redirect. Pesannya dibaca
  // src/routes/+layout.server.ts. Pesan tetap terlihat sampai ditutup atau pengguna pindah halaman,
  // tidak hilang sendiri, supaya sempat dibaca dengan tenang.
  import { page } from "$app/state";
  import CircleCheck from "@lucide/svelte/icons/circle-check";
  import X from "@lucide/svelte/icons/x";
  import type { Flash } from "#lib/flash-format.js";

  let shown = $state<(Flash & { pathname: string }) | null>(null);

  $effect(() => {
    const flash = page.data.flash as Flash | null | undefined;
    if (!flash || flash.id === lastShownId) return;
    lastShownId = flash.id;
    shown = { ...flash, pathname: page.url.pathname };
  });
</script>

{#if shown && shown.pathname === page.url.pathname}
  <div
    role="status"
    class="mb-6 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-base"
    data-testid="flash-message"
  >
    <CircleCheck class="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
    <p class="flex-1 whitespace-pre-line">{shown.message}</p>
    <button
      type="button"
      onclick={() => (shown = null)}
      class="-m-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground md:size-9"
      aria-label="Tutup pesan"
    >
      <X class="size-5" aria-hidden="true" />
    </button>
  </div>
{/if}
