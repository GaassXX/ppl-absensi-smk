<script lang="ts">
  import { ActionForm, FormSection, TextField } from "#lib/components/form/index.js";

  let { action, teacher }: { action?: string; teacher?: { nip: string; name: string; username: string } } = $props();
  const isEdit = $derived(!!teacher);
</script>

<ActionForm {action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah guru"} class="flex flex-col gap-5">
  <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
    <FormSection title="Data guru">
      <TextField name="nip" label="NIP" inputmode="numeric" defaultValue={teacher?.nip} required />
      <TextField name="name" label="Nama lengkap" defaultValue={teacher?.name} hint="Tulis lengkap dengan gelar." required />
    </FormSection>
    <FormSection title="Akun login">
      <TextField
        name="username"
        label="Username"
        autocapitalize="none"
        defaultValue={teacher?.username}
        placeholder="budi.santoso"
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
  </div>
</ActionForm>
