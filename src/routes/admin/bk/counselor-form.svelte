<script lang="ts">
  import { ActionForm, FormSection, TextField } from "#lib/components/form/index.js";

  let { action, counselor }: { action?: string; counselor?: { nip: string; name: string; username: string } } = $props();
  const isEdit = $derived(!!counselor);
</script>

<ActionForm {action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah Guru BK"}>
  <FormSection title="Data Guru BK">
    <TextField name="nip" label="NIP" inputmode="numeric" defaultValue={counselor?.nip} required />
    <TextField name="name" label="Nama lengkap" defaultValue={counselor?.name} hint="Tulis lengkap dengan gelar." required />
  </FormSection>
  <FormSection title="Akun login">
    <TextField
      name="username"
      label="Username"
      autocapitalize="none"
      defaultValue={counselor?.username}
      placeholder="rina.bk"
      hint="Huruf kecil, angka, titik, atau garis bawah."
      required
    />
    <TextField
      name="password"
      label={isEdit ? "Password baru (opsional)" : "Password awal"}
      type="password"
      autocomplete="new-password"
      hint={isEdit ? "Kosongkan jika password tidak diganti. Minimal 8 karakter." : "Minimal 8 karakter."}
      required={!isEdit}
    />
  </FormSection>
</ActionForm>
