<script lang="ts" module>
  import type { PickerClass } from "./class-picker.svelte";

  /** Kelas per tahun ajaran; kelas yang ditampilkan mengikuti tahun ajaran tanggal mulai. */
  export type YearClasses = { id: number; name: string; startDate: string; endDate: string; classes: PickerClass[] };

  export type EventFormValues = {
    name: string;
    type: "LIBUR" | "KEGIATAN";
    dateFrom: string;
    dateTo: string;
    classIds: number[];
    teacherId: number | null;
    startTime: string | null;
    endTime: string | null;
    latitude: string | null;
    longitude: string | null;
    radiusM: number | null;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { ActionForm, FormSection, SelectField, TextField } from "#lib/components/form/index.js";
  import ClassPicker from "./class-picker.svelte";

  let {
    action,
    event,
    years,
    teacherOptions,
    today,
  }: {
    action?: string;
    event?: EventFormValues;
    years: YearClasses[];
    teacherOptions: { value: number; label: string }[];
    today: string;
  } = $props();

  let dateFrom = $state(untrack(() => event?.dateFrom ?? today));
  const year = $derived(years.find((y) => y.startDate <= dateFrom && dateFrom <= y.endDate) ?? null);
</script>

<ActionForm {action} submitLabel={event ? "Simpan perubahan" : "Tambah ke kalender"} class="flex max-w-2xl flex-col gap-5">
  <FormSection title="Kalender">
    <TextField name="name" label="Nama" defaultValue={event?.name} placeholder="Libur Hari Raya / Class Meeting" required />
    <SelectField
      name="type"
      label="Jenis"
      defaultValue={event?.type ?? "LIBUR"}
      options={[
        { value: "LIBUR", label: "Libur (tanpa KBM dan tanpa absensi)" },
        { value: "KEGIATAN", label: "Kegiatan sekolah" },
      ]}
      hint="Pada hari libur, guru tidak bisa membuka sesi pelajaran untuk kelas yang terdampak."
    />
    <div class="grid grid-cols-2 gap-3">
      <TextField
        name="dateFrom"
        label="Dari tanggal"
        type="date"
        defaultValue={event?.dateFrom ?? today}
        oninput={(e) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(e.currentTarget.value)) dateFrom = e.currentTarget.value;
        }}
        required
      />
      <TextField name="dateTo" label="Sampai tanggal" type="date" defaultValue={event?.dateTo ?? today} required />
    </div>
    <!-- Tahun ajaran berganti (tanggal diubah): pilihan kelas tahun lain tidak berlaku lagi. -->
    {#key year?.id ?? "none"}
      <ClassPicker yearName={year?.name ?? null} classes={year?.classes ?? []} defaultSelected={event?.classIds ?? []} />
    {/key}
  </FormSection>

  <FormSection title="Absensi kegiatan (opsional)">
    <p class="text-sm text-muted-foreground">
      Hanya untuk jenis <strong>Kegiatan</strong>. Isi guru penanggung jawab jika kehadiran siswa perlu dicatat (misalnya class
      meeting, upacara, study tour). Penanggung jawab membuka sesi dari berandanya setiap hari kegiatan. Kehadiran kegiatan
      dicatat terpisah dari rekap pelajaran.
    </p>
    <SelectField
      name="teacherId"
      label="Guru penanggung jawab"
      placeholder="Tanpa absensi"
      defaultValue={event?.teacherId}
      options={teacherOptions}
    />
    <div class="grid grid-cols-2 gap-3">
      <TextField name="startTime" label="Jam mulai" type="time" defaultValue={event?.startTime} />
      <TextField name="endTime" label="Jam selesai" type="time" defaultValue={event?.endTime} />
    </div>
    <p class="text-sm font-medium">Lokasi kegiatan di luar sekolah</p>
    <p class="-mt-3 text-sm text-muted-foreground">
      Kosongkan untuk memakai lokasi sekolah yang aktif. Jika GPS tidak memungkinkan, guru pendamping bisa memakai absen manual.
    </p>
    <div class="grid gap-3 sm:grid-cols-3">
      <TextField name="latitude" label="Latitude" inputmode="decimal" defaultValue={event?.latitude} placeholder="-6.1751100" />
      <TextField
        name="longitude"
        label="Longitude"
        inputmode="decimal"
        defaultValue={event?.longitude}
        placeholder="106.8650390"
      />
      <TextField
        name="radiusM"
        label="Radius (meter)"
        type="number"
        inputmode="numeric"
        min={20}
        max={5000}
        defaultValue={event?.radiusM}
      />
    </div>
  </FormSection>
</ActionForm>
