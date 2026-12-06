<script lang="ts">
  import { ActionForm, FormSection, TextField } from "#lib/components/form/index.js";
  import PageHeader from "#lib/components/page-header.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<PageHeader
  title="Pengaturan"
  description="Pengaturan laporan untuk Guru BK dan wali kelas, serta jam pelajaran untuk form jadwal."
/>
<ActionForm action="?/attention" submitLabel="Simpan pengaturan">
  <FormSection title="Siswa perlu perhatian">
    <p class="text-sm text-muted-foreground">
      Siswa ditandai "perlu perhatian" di halaman Guru BK dan wali kelas jika alpa <strong>atau</strong> terlambat mencapai batas di
      bawah dalam periode yang ditentukan. Alpa dihitung dari sesi pelajaran yang sudah berakhir, tanpa izin/sakit/dispensasi yang disetujui.
    </p>
    <div class="grid gap-4 sm:grid-cols-3">
      <TextField
        name="alpaMin"
        label="Batas alpa"
        type="number"
        inputmode="numeric"
        min={1}
        max={100}
        defaultValue={data.attention.alpaMin}
        hint="kali atau lebih"
        required
      />
      <TextField
        name="lateMin"
        label="Batas terlambat"
        type="number"
        inputmode="numeric"
        min={1}
        max={100}
        defaultValue={data.attention.lateMin}
        hint="kali atau lebih"
        required
      />
      <TextField
        name="periodDays"
        label="Periode (hari)"
        type="number"
        inputmode="numeric"
        min={7}
        max={180}
        defaultValue={data.attention.periodDays}
        hint="dihitung mundur dari hari ini"
        required
      />
    </div>
  </FormSection>
</ActionForm>

<ActionForm action="?/lesson" submitLabel="Simpan jam pelajaran" class="mt-8 flex max-w-xl flex-col gap-5">
  <FormSection title="Jam pelajaran">
    <p class="text-sm text-muted-foreground">
      Dipakai tombol <strong>1 JP</strong>, <strong>2 JP</strong>, dan seterusnya di form jadwal untuk mengisi jam selesai
      otomatis. Jadwal yang sudah ada tidak berubah.
    </p>
    <TextField
      name="lessonMinutes"
      label="Lama 1 jam pelajaran (menit)"
      type="number"
      inputmode="numeric"
      min={20}
      max={90}
      defaultValue={data.lesson.lessonMinutes}
      hint="Umumnya 45 menit. Antara 20 dan 90 menit."
      required
    />
  </FormSection>
</ActionForm>
