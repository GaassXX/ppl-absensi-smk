<script lang="ts">
  import { page } from "$app/state";
  import type { Role } from "#lib/enums.js";
  import { cn } from "#lib/utils.js";
  import { visibleNavItems, type NavFeature } from "./nav-config.js";

  /** `header`: deretan menu di header Guru/Siswa pada layar laptop, pengganti menu bawah. */
  type Variant = "sidebar" | "top" | "bottom" | "header";

  let { role, variant, features }: { role: Role; variant: Variant; features?: NavFeature[] } = $props();

  const items = $derived(visibleNavItems(role, features));
  const rootHref = $derived(items[0]?.href ?? "/");

  function isActive(pathname: string, href: string) {
    // Halaman boleh menentukan sendiri menu yang aktif lewat `navActive` di data halaman, misalnya sesi yang sedang
    // berjalan dibuka dari Beranda walaupun alamatnya di bawah Riwayat Sesi.
    const override: unknown = page.data.navActive;
    if (typeof override === "string") return href === override;
    // Menu beranda hanya aktif jika path persis sama, menu lain juga aktif untuk sub-halaman.
    if (href === rootHref) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }
</script>

<nav
  aria-label="Navigasi utama"
  class={cn(
    // Di laptop (md ke atas) jarak dirapatkan agar menu paling bawah tidak terpotong; laci HP tetap lega untuk jari.
    variant === "sidebar" && "flex flex-col gap-1 md:gap-0.5",
    variant === "top" && "grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap",
    variant === "bottom" && "grid auto-cols-fr grid-flow-col",
    // Jika nama pengguna sangat panjang, menu boleh digeser ke samping daripada menimpa tombol nama.
    variant === "header" && "flex items-center gap-1 overflow-x-auto [scrollbar-width:none]",
  )}
>
  {#each items as { href, label, icon: Icon, group }, index (href)}
    {@const active = isActive(page.url.pathname, href)}
    <!-- Judul kelompok di sidebar (I4-10): muncul saat kelompok berganti. Menu tanpa kelompok
         (Pengaturan) cukup diberi garis pemisah. -->
    {#if variant === "sidebar" && group !== (index > 0 ? items[index - 1].group : undefined)}
      {#if group}
        <p class={cn("px-3 pb-1 text-sm font-semibold text-muted-foreground", index > 0 && "pt-4 md:pt-3")} aria-hidden="true">
          {group}
        </p>
      {:else}
        <hr class="mx-3 my-3 border-border md:my-2" aria-hidden="true" />
      {/if}
    {/if}
    <a
      {href}
      aria-current={active ? "page" : undefined}
      class={cn(
        "group/nav flex items-center text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        variant === "sidebar" && [
          "relative gap-3 rounded-lg px-3 py-2 md:py-1.5",
          active
            ? "bg-accent font-semibold text-accent-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        ],
        variant === "top" && [
          "min-w-0 justify-center gap-1.5 rounded-full px-1.5 py-1.5 text-center text-xs whitespace-nowrap sm:shrink-0 sm:justify-start sm:gap-2 sm:px-3 sm:text-sm",
          active
            ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
            : "bg-muted text-muted-foreground hover:text-foreground",
        ],
        variant === "bottom" && [
          "flex-col gap-1 rounded-lg px-0.5 py-2 text-center text-[11px] leading-tight whitespace-nowrap",
          active ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
        ],
        variant === "header" && [
          "min-h-10 shrink-0 gap-2 rounded-lg px-3 whitespace-nowrap",
          active
            ? "bg-accent font-semibold text-accent-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        ],
      )}
    >
      {#if variant === "bottom"}
        <span
          class={cn(
            "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
            active ? "bg-accent text-accent-foreground" : "group-hover/nav:bg-muted",
          )}
        >
          <Icon class="size-5" aria-hidden="true" />
        </span>
      {:else}
        <!-- Di header, ikon baru muncul mulai layar 1280 px: di laptop 1024 px lima menu guru tidak muat dengan ikon.
             Di top (menu pendek HP seperti Guru BK), ikon muncul mulai sm agar 3 menu muat utuh 1 baris di 360 px. -->
        <Icon
          class={cn(
            "size-4 shrink-0",
            (variant === "sidebar" || variant === "header") && active && "text-primary",
            variant === "header" && "hidden xl:block",
            variant === "top" && "hidden sm:block",
          )}
          aria-hidden="true"
        />
      {/if}
      {label}
      {#if variant === "sidebar" && active}
        <span class="absolute inset-y-2 left-0 w-1 rounded-r-full bg-primary" aria-hidden="true"></span>
      {/if}
    </a>
  {/each}
</nav>
