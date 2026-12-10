<script lang="ts">
  // Profil Saya: data akun sesuai peran dan ganti password (PU-12). Dibuka dari nama pengguna di header.
  import KeyRound from "@lucide/svelte/icons/key-round";
  import Avatar from "#lib/components/avatar.svelte";
  import { ActionForm, TextField } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import { ROLE_LABEL } from "#lib/roles.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const user = $derived(data.user);
</script>

{#snippet profile()}
  <section class="surface flex flex-col gap-4 p-5" aria-labelledby="profile-heading">
    <div class="flex items-center gap-4">
      <Avatar name={user.name} class="size-14 text-lg" />
      <div class="min-w-0">
        <h2 id="profile-heading" class="text-lg font-semibold break-words">{user.name}</h2>
        <p class="text-sm text-muted-foreground">{ROLE_LABEL[user.role]}</p>
      </div>
    </div>
    <dl class="divide-y border-t text-sm" data-testid="profile-details">
      {#each data.details as d (d.label)}
        <div class="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2.5">
          <dt class="text-muted-foreground">{d.label}</dt>
          <dd class="font-medium break-words">{d.value}</dd>
        </div>
      {/each}
    </dl>
    {#if user.role !== "ADMIN"}
      <p class="text-sm text-muted-foreground">Ada data yang salah? Hubungi Admin TU untuk memperbaikinya.</p>
    {/if}
  </section>
{/snippet}

{#snippet password()}
  <section class="surface flex flex-col gap-4 p-5" aria-labelledby="password-heading">
    <div class="flex items-center gap-2">
      <KeyRound class="size-5 text-muted-foreground" aria-hidden="true" />
      <h2 id="password-heading" class="text-lg font-semibold">Ganti password</h2>
    </div>
    <ActionForm submitLabel="Ganti password" class="flex flex-col gap-5">
      <!-- Membantu password manager menyimpan password baru untuk akun yang benar. -->
      <input type="text" name="username" autocomplete="username" value={user.username} hidden readonly />
      <TextField
        name="currentPassword"
        label="Password lama"
        type="password"
        autocomplete="current-password"
        hint={user.mustChangePassword ? "Password yang tadi dipakai untuk login." : undefined}
        required
      />
      <TextField
        name="newPassword"
        label="Password baru"
        type="password"
        autocomplete="new-password"
        hint="Minimal 8 karakter, tidak sama dengan username atau NIS."
        required
      />
      <TextField name="confirmPassword" label="Ulangi password baru" type="password" autocomplete="new-password" required />
    </ActionForm>
    <p class="text-sm text-muted-foreground">
      Perangkat lain yang sedang login dengan akun ini tetap masuk sampai sesinya berakhir (paling lama 8 jam). Jika password Anda
      diketahui orang lain, ganti password lalu hubungi Admin TU.
    </p>
  </section>
{/snippet}

<PageHeader title="Profil Saya" description="Data akun Anda dan penggantian password." />

{#if user.mustChangePassword}
  <!-- Login pertama: ganti password dulu, jadi form-nya ditaruh paling atas. -->
  <div class="flex max-w-xl flex-col gap-5">
    <p role="status" class="surface border-warning/40 bg-warning/5 p-3 text-sm" data-testid="must-change-password">
      Akun Anda masih memakai <strong>password awal</strong> dari sekolah (untuk siswa: NIS Anda). Ganti dulu dengan password Anda sendiri
      sebelum memakai aplikasi.
    </p>
    {@render password()}
    {@render profile()}
  </div>
{:else}
  <!-- Dua kolom hanya jika area kontennya lebar (panel Admin/BK). Layout guru, siswa, dan orang tua yang sempit
       tetap satu kolom, walau layarnya lebar. -->
  <div class="@container">
    <div class="grid max-w-5xl items-start gap-5 @4xl:grid-cols-2">
      {@render profile()}
      {@render password()}
    </div>
  </div>
{/if}
