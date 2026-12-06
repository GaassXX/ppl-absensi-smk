<script lang="ts">
  // Layout Admin/TU dan Guru BK: sidebar di layar lebar, menu geser horizontal di HP.
  import type { Snippet } from "svelte";
  import Brand from "#lib/components/brand.svelte";
  import FlashMessage from "#lib/components/flash-message.svelte";
  import { ROLE_LABEL } from "#lib/roles.js";
  import type { CurrentUser } from "#lib/server/auth.js";
  import { visibleNavItems } from "./nav-config.js";
  import NavLinks from "./nav-links.svelte";
  import UserMenu from "./user-menu.svelte";

  let { user, context, children }: { user: CurrentUser; context?: Snippet; children: Snippet } = $props();

  // Menu admin sudah punya judul kelompok sendiri (I4-10).
  const grouped = $derived(visibleNavItems(user.role).some((item) => item.group));
</script>

<div class="flex min-h-full flex-1">
  <aside class="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r bg-sidebar px-3 py-5 md:flex">
    <Brand class="px-2" />
    <div class="flex flex-col gap-2">
      {#if !grouped}
        <p class="px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase" aria-hidden="true">Menu</p>
      {/if}
      <NavLinks role={user.role} variant="sidebar" />
    </div>
    <p class="mt-auto px-3 text-xs text-muted-foreground">Absensi QR Code dan GPS · SMK Putra Perdana Indonesia</p>
  </aside>

  <div class="flex min-w-0 flex-1 flex-col">
    <header class="sticky top-0 z-10 flex flex-col gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur-md md:px-8">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Brand class="md:hidden" subtitle={ROLE_LABEL[user.role]} />
        <!-- Di HP, semester turun ke baris kedua; di layar lebar sejajar dengan menu pengguna. -->
        <div class="order-last flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-1 md:order-none md:w-auto">
          <p class="hidden text-sm text-muted-foreground md:block">Panel {ROLE_LABEL[user.role]}</p>
          {@render context?.()}
        </div>
        <UserMenu {user} />
      </div>
      <div class="-mx-4 px-4 md:hidden">
        <NavLinks role={user.role} variant="top" />
      </div>
    </header>
    <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">
      <FlashMessage />
      {@render children()}
    </main>
  </div>
</div>
