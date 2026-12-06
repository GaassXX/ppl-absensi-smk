<script lang="ts">
  import { ActionForm, FormSection, TextField } from "#lib/components/form/index.js";

  let { action, parent }: { action?: string; parent?: { name: string; username: string } } = $props();
  const isEdit = $derived(!!parent);
</script>

<ActionForm {action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah orang tua"}>
  <FormSection title="Data orang tua / wali">
    <TextField name="name" label="Nama lengkap" defaultValue={parent?.name} required />
  </FormSection>
  <FormSection title="Akun login">
    <TextField
      name="username"
      label="Username"
      autocapitalize="none"
      defaultValue={parent?.username}
      placeholder="ortu.rizky"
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
