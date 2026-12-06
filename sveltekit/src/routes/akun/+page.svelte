<script lang="ts">
  import { ActionForm, TextField } from "#lib/components/form/index.js";
  import { ROLE_LABEL } from "#lib/roles.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const user = $derived(data.user);
</script>

<div class="flex flex-col gap-5">
  <div>
    <h1 class="text-2xl font-bold">Ganti Password</h1>
    <p class="mt-1 text-sm text-muted-foreground">
      Masuk sebagai <strong class="text-foreground">{user.name}</strong> ({ROLE_LABEL[user.role]}, username
      <span class="font-mono">{user.username}</span>).
    </p>
  </div>

  {#if user.mustChangePassword}
    <p role="status" class="surface max-w-xl border-warning/40 bg-warning/5 p-3 text-sm" data-testid="must-change-password">
      Akun Anda masih memakai <strong>password awal</strong> dari sekolah (untuk siswa: NIS Anda). Ganti dulu dengan password Anda sendiri
      sebelum memakai aplikasi.
    </p>
  {/if}

  <ActionForm submitLabel="Ganti password">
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

  <p class="max-w-xl text-sm text-muted-foreground">
    Perangkat lain yang sedang login dengan akun ini tetap masuk sampai sesinya berakhir (paling lama 8 jam). Jika password Anda
    diketahui orang lain, ganti password lalu hubungi Admin TU.
  </p>
</div>
