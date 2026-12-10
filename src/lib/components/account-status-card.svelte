<script lang="ts">
  // Kartu status akun dengan tombol nonaktifkan/aktifkan (S1-10). Action-nya (`setUserActive`) dipindah
  // bersama halaman detail guru, orang tua, Guru BK, dan siswa (MG-10, MG-12).
  import StatusBadge from "#lib/components/data-list/status-badge.svelte";
  import ConfirmActionButton from "#lib/components/form/confirm-button.svelte";
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#lib/components/ui/card/index.js";
  import { cn } from "#lib/utils.js";

  let {
    action,
    username,
    isActive,
    class: className,
  }: {
    /** Alamat action di halaman detail, misalnya "?/setActive". Menerima isian `active` ("true"/"false"). */
    action: string;
    username: string;
    isActive: boolean;
    class?: string;
  } = $props();
</script>

<Card class={cn("max-w-xl", className)}>
  <CardHeader>
    <CardTitle class="flex items-center gap-2 text-base">
      Status akun <StatusBadge active={isActive} />
    </CardTitle>
    <CardDescription>
      Username: <span class="font-mono">{username}</span>.
      {isActive
        ? "Akun yang dinonaktifkan tidak bisa login, tetapi riwayat datanya tetap tersimpan."
        : "Akun ini tidak bisa login sampai diaktifkan kembali."}
    </CardDescription>
  </CardHeader>
  <CardContent>
    <ConfirmActionButton
      {action}
      fields={{ active: String(!isActive) }}
      label={isActive ? "Nonaktifkan akun" : "Aktifkan kembali"}
      confirmLabel={isActive ? "Nonaktifkan akun ini?" : undefined}
      variant={isActive ? "destructive" : "default"}
    />
  </CardContent>
</Card>
