<script lang="ts">
  // Layout mobile-first untuk Guru, Siswa, dan Orang Tua: header atas dan navigasi bawah.
  import type { Snippet } from "svelte";
  import Brand from "#lib/components/brand.svelte";
  import FlashMessage from "#lib/components/flash-message.svelte";
  import { ROLE_LABEL } from "#lib/roles.js";
  import type { CurrentUser } from "#lib/server/auth.js";
  import { visibleNavItems, type NavFeature } from "./nav-config.js";
  import NavLinks from "./nav-links.svelte";
  import UserMenu from "./user-menu.svelte";

  let {
    user,
    features,
    showNav = true,
    children,
  }: {
    user: CurrentUser;
    /** Menu tambahan, misalnya "Kelas Saya" untuk guru yang menjadi wali kelas. */
    features?: NavFeature[];
    /** `false` untuk menyembunyikan menu, misalnya saat password awal belum diganti. */
    showNav?: boolean;
    children: Snippet;
  } = $props();

  const hasBottomNav = $derived(showNav && visibleNavItems(user.role, features).length > 1);
</script>

<div class="mx-auto flex min-h-full w-full max-w-2xl flex-1 flex-col">
  <header class="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur-md">
    <Brand subtitle={ROLE_LABEL[user.role]} />
    <UserMenu {user} compact />
  </header>

  <main class={hasBottomNav ? "flex-1 px-4 py-6 pb-28" : "flex-1 px-4 py-6"}>
    <FlashMessage />
    {@render children()}
  </main>

  {#if hasBottomNav}
    <div
      class="fixed inset-x-0 bottom-0 z-10 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-8px_rgb(0_0_0/0.08)] backdrop-blur-md"
    >
      <div class="mx-auto max-w-2xl px-2">
        <NavLinks role={user.role} variant="bottom" {features} />
      </div>
    </div>
  {/if}
</div>
