<script lang="ts">
  // Nama pengguna di header sekaligus tautan ke Profil Saya (tempat ganti password), lalu tombol Keluar.
  import LogOut from "@lucide/svelte/icons/log-out";
  import { page } from "$app/state";
  import Avatar from "#lib/components/avatar.svelte";
  import { Button } from "#lib/components/ui/button/index.js";
  import { ACCOUNT_PATH } from "#lib/roles.js";
  import type { CurrentUser } from "#lib/server/auth.js";
  import { cn } from "#lib/utils.js";

  let { user, compact = false }: { user: CurrentUser; compact?: boolean } = $props();

  const active = $derived(page.url.pathname === ACCOUNT_PATH);
</script>

<div class="flex min-w-0 items-center gap-1 sm:gap-2">
  <!-- Tombol akun berbentuk kapsul: avatar dan nama. Jarak kiri avatar disamakan dengan jarak atas-bawahnya
       (tinggi 44 px di HP, 40 px di layar lebar), supaya avatar tepat di tengah lengkung kapsul. Saat Profil Saya
       terbuka cukup garis tepinya yang berwarna, supaya avatar tidak tenggelam di latar yang sewarna. -->
  <a
    href={ACCOUNT_PATH}
    aria-current={active ? "page" : undefined}
    title="Profil saya"
    class={cn(
      "flex min-h-11 min-w-0 items-center gap-2.5 rounded-full border bg-card py-1 pr-4 pl-[7px] shadow-xs transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-10 md:pl-[5px]",
      compact && "max-sm:pl-4",
      active && "border-primary/60 ring-2 ring-primary/15 hover:bg-card",
    )}
  >
    <Avatar name={user.name} class={cn("size-7 text-[0.7rem]", compact && "hidden sm:inline-flex")} />
    <span class="sr-only">Profil saya:</span>
    <span class="max-w-32 truncate text-sm font-medium sm:max-w-48">{user.name}</span>
  </a>
  <!-- Keluar lewat POST ke src/routes/logout/+server.ts, tanpa use:enhance: halaman dimuat ulang penuh. Di HP tombolnya
       hanya ikon, dibuat 44 x 44 px supaya mudah disentuh. -->
  <form method="POST" action="/logout">
    <Button type="submit" variant="ghost" size="sm" aria-label="Keluar" class="text-muted-foreground max-sm:size-11 max-sm:px-0">
      <LogOut class="size-3.5 max-sm:size-5" aria-hidden="true" />
      <span class="hidden sm:inline">Keluar</span>
    </Button>
  </form>
</div>
