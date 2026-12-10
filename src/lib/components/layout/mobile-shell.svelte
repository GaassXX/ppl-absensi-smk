<script lang="ts">
  // Layout mobile-first untuk Guru, Siswa, dan Orang Tua: header atas dan navigasi bawah. Di layar laptop (lg ke atas)
  // menu pindah ke header, karena menu di dasar layar lebar jauh dari isi dan tidak lazim di laptop.
  import type { Snippet } from "svelte";
  import Brand from "#lib/components/brand.svelte";
  import FlashMessage from "#lib/components/flash-message.svelte";
  import { ROLE_LABEL } from "#lib/roles.js";
  import type { CurrentUser } from "#lib/server/auth.js";
  import { cn } from "#lib/utils.js";
  import { visibleNavItems, type NavFeature } from "./nav-config.js";
  import NavLinks from "./nav-links.svelte";
  import UserMenu from "./user-menu.svelte";

  let {
    user,
    features,
    showNav = true,
    wide = false,
    children,
  }: {
    user: CurrentUser;
    /** Menu tambahan, misalnya "Kelas Saya" untuk guru yang menjadi wali kelas. */
    features?: NavFeature[];
    /** `false` untuk menyembunyikan menu, misalnya saat password awal belum diganti. */
    showNav?: boolean;
    /** Lebih lebar di layar laptop, untuk guru yang halamannya berisi tabel dan daftar hadir. */
    wide?: boolean;
    children: Snippet;
  } = $props();

  const hasNav = $derived(showNav && visibleNavItems(user.role, features).length > 1);
  // Header dan isi halaman sama lebar, supaya logo sejajar dengan isi halaman. Di HP tetap max-w-2xl.
  const width = $derived(wide ? "lg:max-w-5xl xl:max-w-6xl" : "lg:max-w-4xl");
</script>

<div class="flex min-h-full w-full flex-1 flex-col">
  <header class="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-md">
    <div
      class={cn("mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-3 lg:gap-4 lg:px-6 xl:gap-6", width)}
    >
      <Brand subtitle={ROLE_LABEL[user.role]} compact class="lg:shrink-0" />
      {#if hasNav}
        <div class="hidden min-w-0 flex-1 lg:block">
          <NavLinks role={user.role} variant="header" {features} />
        </div>
      {/if}
      <UserMenu {user} compact />
    </div>
  </header>

  <main
    class={cn(
      "mx-auto w-full max-w-2xl flex-1 px-4 py-6 lg:px-6",
      width,
      hasNav && "pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-10",
    )}
  >
    <FlashMessage />
    {@render children()}
  </main>

  {#if hasNav}
    <div
      class="fixed inset-x-0 bottom-0 z-10 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-8px_rgb(0_0_0/0.08)] backdrop-blur-md lg:hidden"
    >
      <div class="mx-auto max-w-2xl px-2">
        <NavLinks role={user.role} variant="bottom" {features} />
      </div>
    </div>
  {/if}
</div>
