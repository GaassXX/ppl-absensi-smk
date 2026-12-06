<script lang="ts">
  // Keluar, pindah sekolah, atau lulus (I4-05). Akibatnya ditampilkan sebelum disimpan.
  import { formatDay } from "#lib/academic.js";
  import { ActionForm, SelectField, TextField } from "#lib/components/form/index.js";

  let { studentName, currentClass, today }: { studentName: string; currentClass: string | null; today: string } = $props();

  const EXIT_OPTIONS = [
    { value: "PINDAH", label: "Pindah sekolah" },
    { value: "KELUAR", label: "Keluar" },
    { value: "LULUS", label: "Lulus" },
  ];

  function confirm(formData: FormData) {
    const status = EXIT_OPTIONS.find((o) => o.value === formData.get("status"));
    const date = String(formData.get("date") ?? "");
    if (!status || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    return [
      `${studentName} tercatat ${status.label} dengan hari terakhir ${formatDay(date, { withWeekday: true })}.`,
      currentClass
        ? `Riwayat kelas ${currentClass} ditutup pada tanggal itu dan akun login dinonaktifkan.`
        : "Akun login dinonaktifkan.",
      "Riwayat kehadiran tetap tersimpan.",
    ].join("\n");
  }
</script>

<!-- Form Pindah kelas di halaman yang sama juga punya isian `date`, jadi id isian di sini diberi awalan. -->
<ActionForm
  action="?/exit"
  submitLabel="Simpan status"
  pendingLabel="Memproses..."
  idPrefix="exit"
  class="surface flex flex-col gap-5 p-5"
  {confirm}
>
  <SelectField name="status" label="Status" placeholder="Pilih status" options={EXIT_OPTIONS} />
  <TextField
    name="date"
    label="Hari terakhir di sekolah"
    type="date"
    defaultValue={today}
    hint="Setelah tanggal ini siswa tidak lagi dihitung di daftar hadir."
    required
  />
</ActionForm>
