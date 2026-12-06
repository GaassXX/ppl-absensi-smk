<script lang="ts" module>
  export type ClassFormValues = {
    academicYearId: number;
    grade: number | null;
    majorId: number | null;
    section: number;
    name: string;
    homeroomTeacherId: number | null;
  };
  export type ClassFormData = {
    years: { value: number; label: string }[];
    majors: { id: number; code: string; name: string }[];
    teachers: { value: number; label: string }[];
    /** Per tahun ajaran: guru -> kelas yang sudah ia walikan (selain kelas ini). */
    homeroomsByYear: Record<number, Record<number, string[]>>;
  };
</script>

<script lang="ts">
  // Form kelas (I4-03). Admin memilih tingkat, jurusan, dan nomor rombel; nama "XI RPL 1" terisi otomatis
  // dan tetap bisa diubah.
  import { ActionForm } from "#lib/components/form/index.js";
  import ClassFields from "./class-fields.svelte";

  let {
    action,
    initial,
    data,
    lockYear,
    isEdit = false,
    returnTo,
  }: {
    action?: string;
    initial: ClassFormValues;
    data: ClassFormData;
    /** Alasan tahun ajaran tidak bisa diganti, misalnya kelas sudah punya siswa. */
    lockYear?: string;
    isEdit?: boolean;
    /** Halaman tujuan setelah simpan, misalnya "kenaikan:12" (kembali ke kenaikan kelas asal 12). */
    returnTo?: string;
  } = $props();
</script>

<ActionForm {action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah kelas"}>
  {#if returnTo}<input type="hidden" name="returnTo" value={returnTo} />{/if}
  <ClassFields {initial} {data} {lockYear} />
</ActionForm>
