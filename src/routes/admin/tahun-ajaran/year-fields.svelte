<script lang="ts" module>
  export type YearFormDates = {
    startDate: string;
    endDate: string;
    sem1Start: string;
    sem1End: string;
    sem2Start: string;
    sem2End: string;
  };
</script>

<script lang="ts">
  // Isian form tahun ajaran (I4-02). Admin cukup memilih tahun mulai; nama dan usulan tanggal terisi otomatis.
  import { untrack } from "svelte";
  import { academicYearName, defaultYearDates } from "#lib/academic.js";
  import { getFormContext } from "#lib/components/form/context.js";
  import { FormSection, SelectField, TextField } from "#lib/components/form/index.js";

  let {
    startYear: initialYear,
    startYearOptions,
    dates,
  }: {
    startYear: number;
    /** Hanya saat menambah: tahun mulai yang bisa dipilih. Saat mengubah, tahun mulai tetap. */
    startYearOptions?: number[];
    /** Tanggal tersimpan (saat mengubah). Saat menambah, tanggal diusulkan dari tahun mulai. */
    dates?: YearFormDates;
  } = $props();

  function suggestedDates(year: number): YearFormDates {
    const d = defaultYearDates(year);
    return {
      startDate: d.startDate,
      endDate: d.endDate,
      sem1Start: d.semesters[0].startDate,
      sem1End: d.semesters[0].endDate,
      sem2Start: d.semesters[1].startDate,
      sem2End: d.semesters[1].endDate,
    };
  }

  const form = getFormContext();
  // Nilai awal saja, seperti useState di versi React: setelah itu diubah oleh pilihan tahun mulai.
  let startYear = $state(untrack(() => Number(form.state.values?.startYear ?? initialYear)));
  const value = $derived(dates && startYear === initialYear ? dates : suggestedDates(startYear));
</script>

<FormSection title="Tahun ajaran">
  {#if startYearOptions}
    <SelectField
      name="startYear"
      label="Tahun mulai"
      options={startYearOptions.map((y) => ({ value: y, label: String(y) }))}
      defaultValue={initialYear}
      onChange={(v) => (startYear = Number(v))}
      hint="Tanggal di bawah ikut menyesuaikan saat tahun mulai diganti."
    />
  {/if}
  <div class="flex flex-col gap-1">
    <p class="text-sm font-medium">Nama tahun ajaran</p>
    <p class="text-lg font-semibold" data-testid="year-name">{academicYearName(startYear)}</p>
  </div>
  <div class="grid gap-4 sm:grid-cols-2">
    <TextField name="startDate" label="Berlaku dari" type="date" defaultValue={value.startDate} required />
    <TextField name="endDate" label="Sampai" type="date" defaultValue={value.endDate} required />
  </div>
  <p class="-mt-2 text-sm text-muted-foreground">
    Biasanya 1 Juli sampai 30 Juni. Selama rentang ini siswa tetap tercatat di kelasnya, termasuk saat libur semester.
  </p>
</FormSection>

<FormSection title="Semester Ganjil">
  <div class="grid gap-4 sm:grid-cols-2">
    <TextField name="sem1Start" label="Mulai" type="date" defaultValue={value.sem1Start} required />
    <TextField name="sem1End" label="Selesai" type="date" defaultValue={value.sem1End} required />
  </div>
</FormSection>

<FormSection title="Semester Genap">
  <div class="grid gap-4 sm:grid-cols-2">
    <TextField name="sem2Start" label="Mulai" type="date" defaultValue={value.sem2Start} required />
    <TextField name="sem2End" label="Selesai" type="date" defaultValue={value.sem2End} required />
  </div>
</FormSection>

<p class="text-sm text-muted-foreground">
  Sesuaikan tanggal semester dengan kalender pendidikan provinsi. Guru hanya bisa membuka sesi pelajaran di dalam rentang
  semester, dan jadwal pelajaran disusun per semester.
</p>
