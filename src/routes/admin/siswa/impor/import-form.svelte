<script lang="ts" module>
  import type { ImportClass } from "#lib/validation/student-import.js";

  export type ImportYear = { id: number; name: string; joinDate: string; classes: ImportClass[] };
</script>

<script lang="ts">
  // Form impor siswa dengan pratinjau isi file sebelum dikirim (PU-14, I4-05). Pratinjau memakai fungsi yang sama
  // dengan action, jadi kesalahan format sudah terlihat sebelum impor. NIS/NISN yang sudah terdaftar baru bisa
  // diperiksa server saat impor.
  import { untrack } from "svelte";
  import { formatDay } from "#lib/academic.js";
  import { ActionForm, FileField, SelectField } from "#lib/components/form/index.js";
  import { parseStudentCsv } from "#lib/validation/student-import.js";
  import ImportPreview from "./import-preview.svelte";

  let { years, defaultYearId, defaultClassId }: { years: ImportYear[]; defaultYearId: number; defaultClassId?: number } =
    $props();

  // Nilai awal saja, seperti useState di versi React; setelah itu mengikuti pilihan di form.
  let yearId = $state(untrack(() => String(defaultYearId)));
  let classId = $state(untrack(() => (defaultClassId ? String(defaultClassId) : "")));
  let fileText = $state<string | null>(null);

  const year = $derived(years.find((y) => String(y.id) === yearId) ?? years[0]);
  const classForAll = $derived(year.classes.find((c) => String(c.id) === classId) ?? null);
  const preview = $derived(fileText === null ? null : parseStudentCsv(fileText, { classForAll, classes: year.classes }));
  const readyCount = $derived(preview?.ok && preview.errors.length === 0 ? preview.rows.length : 0);
</script>

<!-- Tombol menyebut jumlah siswa dari pratinjau, supaya admin tahu persis apa yang akan disimpan. -->
<ActionForm
  submitLabel={readyCount > 0 ? `Impor ${readyCount} siswa` : "Impor siswa"}
  pendingLabel="Mengimpor..."
  enctype="multipart/form-data"
>
  <div class="grid gap-4 sm:grid-cols-2">
    <SelectField
      name="academicYearId"
      label="Tahun ajaran"
      options={years.map((y) => ({ value: y.id, label: y.name }))}
      defaultValue={defaultYearId}
      onChange={(value) => {
        yearId = value;
        classId = "";
      }}
      hint="Siswa tercatat di kelasnya mulai {formatDay(year.joinDate)}."
    />
    <!-- Pilihan kelas kembali kosong saat tahun ajaran diganti (pengganti `key` di versi React). -->
    {#key year.id}
      <SelectField
        name="classId"
        label="Kelas"
        placeholder="Banyak kelas (sesuai kolom kelas di file)"
        options={year.classes.map((c) => ({ value: c.id, label: c.name }))}
        defaultValue={year.id === defaultYearId ? defaultClassId : undefined}
        onChange={(value) => (classId = value)}
        hint={classForAll
          ? "Semua siswa di file masuk ke kelas ini; file cukup berisi kolom nis dan nama."
          : "File wajib punya kolom kelas."}
      />
    {/key}
  </div>
  <FileField
    name="file"
    label="File CSV"
    accept=".csv,text/csv"
    required
    onFileChange={async (file) => (fileText = file ? await file.text() : null)}
  />
  {#if preview}<ImportPreview {preview} />{/if}
</ActionForm>
