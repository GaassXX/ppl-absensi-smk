<script lang="ts">
  import { ActionForm, CheckboxField, SelectField, TextField } from "#lib/components/form/index.js";
  import type { SubjectGroup } from "#lib/enums.js";
  import { SUBJECT_GROUP_LABEL } from "#lib/validation/academic.js";

  let {
    action,
    subject,
  }: {
    action?: string;
    subject?: { name: string; code: string | null; group: SubjectGroup; isActive: boolean };
  } = $props();
</script>

<ActionForm {action} submitLabel={subject ? "Simpan perubahan" : "Tambah mapel"}>
  <TextField
    name="name"
    label="Nama mata pelajaran"
    defaultValue={subject?.name}
    placeholder="Basis Data"
    maxlength={100}
    required
  />
  <div class="grid gap-4 sm:grid-cols-2">
    <TextField
      name="code"
      label="Kode (boleh kosong)"
      defaultValue={subject?.code}
      placeholder="BD"
      maxlength={20}
      autocapitalize="characters"
    />
    <SelectField
      name="group"
      label="Kelompok"
      defaultValue={subject?.group ?? "UMUM"}
      options={Object.entries(SUBJECT_GROUP_LABEL).map(([value, label]) => ({ value, label }))}
    />
  </div>
  {#if subject}
    <CheckboxField
      name="isActive"
      label="Aktif (bisa dipilih di form jadwal)"
      defaultChecked={subject.isActive}
      hint="Mapel yang sudah dipakai jadwal tidak bisa dihapus, hanya dinonaktifkan. Jadwal yang sudah ada tetap berjalan."
    />
  {/if}
</ActionForm>
