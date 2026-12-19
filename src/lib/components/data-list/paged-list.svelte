<script lang="ts" generics="T">
  // D-31: daftar panjang dibagi per halaman di browser, terbaru lebih dulu, supaya halaman riwayat tidak perlu
  // digulir jauh ke bawah. Halaman kembali ke 1 setiap kali datanya berganti, misalnya setelah periode diganti.
  import ChevronLeft from "@lucide/svelte/icons/chevron-left";
  import ChevronRight from "@lucide/svelte/icons/chevron-right";
  import { tick, type Snippet } from "svelte";
  import { Button } from "#lib/components/ui/button/index.js";
  import { pageOf } from "#lib/pagination.js";

  let {
    items,
    size,
    label,
    children,
  }: {
    items: T[];
    size: number;
    /** Nama navigasi halaman untuk pembaca layar, misalnya "Halaman riwayat per pelajaran". */
    label: string;
    children: Snippet<[T[]]>;
  } = $props();

  // `$derived` yang boleh diisi: nilainya kembali ke 1 jika `items` berganti.
  let page = $derived.by(() => {
    void items;
    return 1;
  });
  const view = $derived(pageOf(items, page, size));
  let top = $state<HTMLElement | null>(null);

  async function go(next: number) {
    page = next;
    await tick();
    // Tombol ada di bawah daftar. Setelah pindah halaman, awal daftar dibawa ke layar (di bawah header yang
    // menempel), supaya pengguna tidak tertinggal di tengah atau di bawah daftar.
    if (top && top.getBoundingClientRect().top < 96) top.scrollIntoView({ block: "start" });
  }
</script>

<div bind:this={top} class="flex scroll-mt-24 flex-col gap-2">
  {@render children(view.items)}
  {#if view.pages > 1}
    <nav aria-label={label} class="flex items-center justify-between gap-2 pt-1">
      <Button variant="outline" disabled={view.page <= 1} onclick={() => go(view.page - 1)}>
        <ChevronLeft data-icon="inline-start" />
        Lebih baru
      </Button>
      <span class="text-center text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Halaman {view.page} dari {view.pages}
      </span>
      <Button variant="outline" disabled={view.page >= view.pages} onclick={() => go(view.page + 1)}>
        Lebih lama
        <ChevronRight data-icon="inline-end" />
      </Button>
    </nav>
  {/if}
</div>
