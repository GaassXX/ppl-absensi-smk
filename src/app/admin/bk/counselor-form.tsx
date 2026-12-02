import { ActionForm } from "@/components/form/action-form";
import { FormSection, TextField } from "@/components/form/fields";
import type { FormState } from "@/lib/forms";

export function CounselorForm({
  action,
  counselor,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  counselor?: { nip: string; name: string; username: string };
}) {
  const isEdit = !!counselor;
  return (
    <ActionForm action={action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah Guru BK"}>
      <FormSection title="Data Guru BK">
        <TextField name="nip" label="NIP" inputMode="numeric" defaultValue={counselor?.nip} required />
        <TextField name="name" label="Nama lengkap" defaultValue={counselor?.name} hint="Tulis lengkap dengan gelar." required />
      </FormSection>
      <FormSection title="Akun login">
        <TextField
          name="username"
          label="Username"
          autoCapitalize="none"
          defaultValue={counselor?.username}
          placeholder="rina.bk"
          hint="Huruf kecil, angka, titik, atau garis bawah."
          required
        />
        <TextField
          name="password"
          label={isEdit ? "Password baru (opsional)" : "Password awal"}
          type="password"
          autoComplete="new-password"
          hint={isEdit ? "Kosongkan jika password tidak diganti. Minimal 8 karakter." : "Minimal 8 karakter."}
          required={!isEdit}
        />
      </FormSection>
    </ActionForm>
  );
}
