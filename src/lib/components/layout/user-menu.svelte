<script lang="ts">
  import KeyRound from "@lucide/svelte/icons/key-round";
  import LogOut from "@lucide/svelte/icons/log-out";
  import Avatar from "#lib/components/avatar.svelte";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
  import { ACCOUNT_PATH, ROLE_LABEL } from "#lib/roles.js";
  import type { CurrentUser } from "#lib/server/auth.js";

  let { user, compact = false }: { user: CurrentUser; compact?: boolean } = $props();
</script>

<div class="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
  <Avatar name={user.name} class={compact ? "hidden sm:inline-flex" : undefined} />
  <div class="min-w-0 text-right sm:text-left">
    <p class="max-w-32 truncate text-sm font-semibold sm:max-w-48">{user.name}</p>
    <!-- Peran tidak ditulis ulang jika namanya sudah sama, misalnya akun "Admin TU". -->
    {#if !compact && user.name !== ROLE_LABEL[user.role]}
      <p class="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</p>
    {/if}
  </div>
  <a
    href={ACCOUNT_PATH}
    aria-label="Ganti password"
    title="Ganti password"
    class={buttonVariants({ variant: "ghost", size: "sm", class: "text-muted-foreground max-sm:px-2" })}
  >
    <KeyRound aria-hidden="true" />
    <span class="hidden sm:inline">Ganti password</span>
  </a>
  <!-- Keluar lewat POST ke src/routes/logout/+server.ts, tanpa use:enhance: halaman dimuat ulang penuh. -->
  <form method="POST" action="/logout">
    <Button type="submit" variant="ghost" size="sm" aria-label="Keluar" class="text-muted-foreground max-sm:px-2">
      <LogOut aria-hidden="true" />
      <span class="hidden sm:inline">Keluar</span>
    </Button>
  </form>
</div>
