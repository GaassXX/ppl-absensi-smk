<script lang="ts">
  // Pindah kelas atau daftar ke kelas (I4-05). Akibatnya ditampilkan sebelum disimpan.
  import { formatDay } from "#lib/academic.js";
  import { ActionForm, SelectField, TextField } from "#lib/components/form/index.js";
  import { classSelectGroups, type ClassChoiceGroup } from "./class-field.svelte";

  let {
    studentName,
    current,
    groups,
    today,
  }: {
    studentName: string;
    current: { name: string; joinedAt: string } | null;
    groups: ClassChoiceGroup[];
    today: string;
  } = $props();

  const classes = $derived(groups.flatMap((g) => g.options));

  function confirm(formData: FormData) {
    const cls = classes.find((c) => String(c.id) === formData.get("classId"));
    const date = String(formData.get("date") ?? "");
    if (!cls || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null; // biar server yang menunjukkan isian yang kurang
    if (current && date === current.joinedAt) {
      return `Kelas ${studentName} diperbaiki: ${current.name} diganti ${cls.name} sejak ${formatDay(date)}.\nPakai ini hanya jika kelas sebelumnya salah input.`;
    }
    return `Mulai ${formatDay(date, { withWeekday: true })}, ${studentName} terdaftar di ${cls.name}.${
      current ? `\nKehadiran sebelum tanggal itu tetap tercatat di ${current.name}.` : ""
    }`;
  }
</script>

<ActionForm
  action="?/move"
  submitLabel={current ? "Pindahkan kelas" : "Daftarkan ke kelas"}
  pendingLabel="Memproses..."
  class="surface flex flex-col gap-5 p-5"
  {confirm}
>
  <SelectField
    name="classId"
    label={current ? "Kelas tujuan" : "Kelas"}
    placeholder="Pilih kelas"
    groups={classSelectGroups(groups)}
  />
  <TextField
    name="date"
    label="Mulai tanggal"
    type="date"
    defaultValue={today}
    min={current?.joinedAt}
    hint={current
      ? `Hari pertama di kelas baru. Isi ${formatDay(current.joinedAt)} (tanggal masuk ${current.name}) jika kelas sebelumnya salah input.`
      : "Hari pertama siswa mengikuti pelajaran di kelas ini."}
    required
  />
</ActionForm>
