import { ActionForm } from "@/components/form/action-form";
import { CheckboxField, SelectField, TextField } from "@/components/form/fields";
import type { FormState } from "@/lib/forms";
import { SUBJECT_GROUP_LABEL } from "@/lib/validation/academic";

export function SubjectForm({
  action,
  subject,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  subject?: { name: string; code: string | null; group: "UMUM" | "KEJURUAN"; isActive: boolean };
}) {
  return (
    <ActionForm action={action} submitLabel={subject ? "Simpan perubahan" : "Tambah mapel"}>
      <TextField name="name" label="Nama mata pelajaran" defaultValue={subject?.name} placeholder="Basis Data" maxLength={100} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="code" label="Kode (boleh kosong)" defaultValue={subject?.code} placeholder="BD" maxLength={20} autoCapitalize="characters" />
        <SelectField
          name="group"
          label="Kelompok"
          defaultValue={subject?.group ?? "UMUM"}
          options={Object.entries(SUBJECT_GROUP_LABEL).map(([value, label]) => ({ value, label }))}
        />
      </div>
      {subject && (
        <CheckboxField
          name="isActive"
          label="Aktif (bisa dipilih di form jadwal)"
          defaultChecked={subject.isActive}
          hint="Mapel yang sudah dipakai jadwal tidak bisa dihapus, hanya dinonaktifkan. Jadwal yang sudah ada tetap berjalan."
        />
      )}
    </ActionForm>
  );
}
