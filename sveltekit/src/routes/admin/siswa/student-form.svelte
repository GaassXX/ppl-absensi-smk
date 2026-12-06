<script lang="ts" module>
  export const GENDER_OPTIONS = [
    { value: "L", label: "Laki-laki" },
    { value: "P", label: "Perempuan" },
  ];

  export type StudentFormValues = {
    nis: string;
    nisn: string | null;
    name: string;
    gender: "L" | "P" | null;
    entryYear: number | null;
    parentId: number | null;
  };
</script>

<script lang="ts">
  // Form siswa (I4-05): kelas dipilih dari daftar, ditambah NISN, jenis kelamin, dan angkatan.
  // Kelas hanya dipilih saat menambah; setelah itu kelas diubah lewat "Pindah kelas" agar riwayat tetap utuh.
  import { ActionForm, FormSection, SelectField, TextField, type SelectOption } from "#lib/components/form/index.js";
  import ClassField, { type ClassChoiceGroup } from "./class-field.svelte";

  let {
    action,
    student,
    classGroups,
    defaultClassId,
    defaultEntryYear,
    parentOptions,
  }: {
    action?: string;
    student?: StudentFormValues;
    /** Hanya saat menambah siswa. */
    classGroups?: ClassChoiceGroup[];
    defaultClassId?: number;
    /** Angkatan awal saat menambah siswa. */
    defaultEntryYear?: number;
    parentOptions: SelectOption[];
  } = $props();

  const isEdit = $derived(!!student);
</script>

<ActionForm {action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah siswa"}>
  <FormSection title="Data siswa">
    <div class="grid gap-4 sm:grid-cols-2">
      <TextField
        name="nis"
        label="NIS"
        inputmode="numeric"
        defaultValue={student?.nis}
        hint="NIS juga dipakai sebagai username login siswa."
        required
      />
      <TextField
        name="nisn"
        label="NISN (boleh kosong)"
        inputmode="numeric"
        maxlength={10}
        defaultValue={student?.nisn}
        hint="10 digit dari Dapodik. Bisa dilengkapi nanti."
      />
    </div>
    <TextField name="name" label="Nama lengkap" defaultValue={student?.name} required />
    <div class="grid gap-4 sm:grid-cols-2">
      <SelectField
        name="gender"
        label="Jenis kelamin"
        placeholder="Pilih"
        options={GENDER_OPTIONS}
        defaultValue={student?.gender}
      />
      <TextField
        name="entryYear"
        label="Angkatan (tahun masuk)"
        type="number"
        inputmode="numeric"
        min={2000}
        max={2100}
        defaultValue={student ? student.entryYear : defaultEntryYear}
      />
    </div>
    <SelectField
      name="parentId"
      label="Orang tua / wali"
      placeholder="Belum dihubungkan"
      options={parentOptions}
      defaultValue={student?.parentId}
      hint="Akun orang tua dibuat lebih dulu di menu Orang Tua."
    />
  </FormSection>

  {#if classGroups}
    <ClassField groups={classGroups} {defaultClassId} />
  {/if}

  <FormSection title={isEdit ? "Ganti password (opsional)" : "Akun login"}>
    <TextField
      name="password"
      label={isEdit ? "Password baru" : "Password awal (boleh kosong)"}
      type="password"
      autocomplete="new-password"
      hint={isEdit
        ? "Kosongkan jika password tidak diganti. Minimal 8 karakter."
        : "Kosongkan untuk memakai NIS sebagai password awal; siswa wajib menggantinya saat login pertama. Jika diisi, minimal 8 karakter."}
    />
  </FormSection>
</ActionForm>
