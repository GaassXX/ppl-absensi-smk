<script lang="ts">
  // Layout Admin/TU dan Guru BK: sidebar di layar lebar. Di HP, menu admin yang panjang dibuka dari tombol Menu
  // (laci dari kiri, isinya sama dengan sidebar). Menu Guru BK yang pendek tetap tampil sebagai deretan tombol.
  import type { Snippet } from "svelte";
  import { Dialog } from "bits-ui";
  import { afterNavigate } from "$app/navigation";
  import MenuIcon from "@lucide/svelte/icons/menu";
  import X from "@lucide/svelte/icons/x";
  import BrandMark from "#lib/components/brand-mark.svelte";
  import Brand from "#lib/components/brand.svelte";
  import FlashMessage from "#lib/components/flash-message.svelte";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import type { CurrentUser } from "#lib/server/auth.js";
  import { visibleNavItems } from "./nav-config.js";
  import NavLinks from "./nav-links.svelte";
  import UserMenu from "./user-menu.svelte";

  let { user, context, children }: { user: CurrentUser; context?: Snippet; children: Snippet } = $props();

  // Menu admin sudah punya judul kelompok sendiri (I4-10).
  const grouped = $derived(visibleNavItems(user.role).some((item) => item.group));

  let menuOpen = $state(false);

  // Laci ditutup begitu salah satu menu dipilih, juga jika menu itu halaman yang sedang dibuka.
  afterNavigate(() => {
    menuOpen = false;
  });
</script>

<div class="flex min-h-full flex-1">
  <aside class="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r bg-sidebar px-3 py-4 md:flex">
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
        <div class="flex min-w-0 flex-1 items-center gap-2 md:hidden">
          {#if grouped}
            <Dialog.Root bind:open={menuOpen}>
              <Dialog.Trigger class={buttonVariants({ variant: "outline", class: "px-3" })}>
                <MenuIcon aria-hidden="true" />
                Menu
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay
                  class="fixed inset-0 z-40 bg-foreground/40 transition-opacity duration-200 starting:opacity-0 md:hidden"
                />
                <Dialog.Content
                  class="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col gap-4 overflow-y-auto border-r bg-sidebar px-3 py-4 shadow-xl transition-transform duration-200 outline-none starting:-translate-x-full md:hidden"
                >
                  <div class="flex items-center justify-between gap-2 pl-2">
                    <Dialog.Title class="text-lg font-semibold">Menu</Dialog.Title>
                    <Dialog.Close class={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Tutup menu">
                      <X class="size-5" aria-hidden="true" />
                    </Dialog.Close>
                  </div>
                  <NavLinks role={user.role} variant="sidebar" />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          {:else}
            <!-- Di HP cukup logonya: nama aplikasi dan nama pengguna tidak muat dalam satu baris. -->
            <BrandMark />
          {/if}
        </div>
        <!-- Di HP, semester turun ke baris kedua; di layar lebar sejajar dengan menu pengguna. -->
        {#if context}
          <div class="order-last flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-1 md:order-none md:w-auto">
            {@render context()}
          </div>
        {/if}
        <div class="ml-auto shrink-0">
          <UserMenu {user} />
        </div>
      </div>
      {#if !grouped}
        <div class="-mx-4 px-4 md:hidden">
          <NavLinks role={user.role} variant="top" />
        </div>
      {/if}
    </header>
    <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">
      <FlashMessage />
      {@render children()}
    </main>
  </div>
</div>
