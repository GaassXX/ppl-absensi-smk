import { ActionForm } from "@/components/form/action-form";
import { FieldError, FormSection, SelectField, TextField } from "@/components/form/fields";
import type { FormState } from "@/lib/forms";

export type EventFormValues = {
  name: string;
  type: "LIBUR" | "KEGIATAN";
  dateFrom: string;
  dateTo: string;
  classNames: string[];
  teacherId: number | null;
  startTime: string | null;
  endTime: string | null;
  latitude: string | null;
  longitude: string | null;
  radiusM: number | null;
};

export function EventForm({
  action,
  event,
  classNames,
  teacherOptions,
  today,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  event?: EventFormValues;
  classNames: string[];
  teacherOptions: { value: number; label: string }[];
  today: string;
}) {
  return (
    <ActionForm action={action} submitLabel={event ? "Simpan perubahan" : "Tambah ke kalender"} className="flex max-w-2xl flex-col gap-5">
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
        <div className="grid grid-cols-2 gap-3">
          <TextField name="dateFrom" label="Dari tanggal" type="date" defaultValue={event?.dateFrom ?? today} required />
          <TextField name="dateTo" label="Sampai tanggal" type="date" defaultValue={event?.dateTo ?? today} required />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Kelas yang terdampak</legend>
          <p className="text-xs text-muted-foreground">Kosongkan semua pilihan untuk seluruh kelas.</p>
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {classNames.map((c) => (
              <label key={c} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-muted">
                <input type="checkbox" name="classNames" value={c} defaultChecked={event?.classNames.includes(c)} className="size-4 accent-primary" />
                {c}
              </label>
            ))}
          </div>
          <FieldError name="classNames" />
        </fieldset>
      </FormSection>

      <FormSection title="Absensi kegiatan (opsional)">
        <p className="text-sm text-muted-foreground">
          Hanya untuk jenis <strong>Kegiatan</strong>. Isi guru penanggung jawab jika kehadiran siswa perlu dicatat (misalnya class meeting,
          upacara, study tour). Penanggung jawab membuka sesi dari berandanya setiap hari kegiatan. Kehadiran kegiatan dicatat terpisah dari
          rekap pelajaran.
        </p>
        <SelectField name="teacherId" label="Guru penanggung jawab" placeholder="Tanpa absensi" defaultValue={event?.teacherId} options={teacherOptions} />
        <div className="grid grid-cols-2 gap-3">
          <TextField name="startTime" label="Jam mulai" type="time" defaultValue={event?.startTime} />
          <TextField name="endTime" label="Jam selesai" type="time" defaultValue={event?.endTime} />
        </div>
        <p className="text-sm font-medium">Lokasi kegiatan di luar sekolah</p>
        <p className="-mt-3 text-xs text-muted-foreground">
          Kosongkan untuk memakai lokasi sekolah yang aktif. Jika GPS tidak memungkinkan, guru pendamping bisa memakai absen manual.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField name="latitude" label="Latitude" inputMode="decimal" defaultValue={event?.latitude} placeholder="-6.1751100" />
          <TextField name="longitude" label="Longitude" inputMode="decimal" defaultValue={event?.longitude} placeholder="106.8650390" />
          <TextField name="radiusM" label="Radius (meter)" type="number" inputMode="numeric" min={20} max={5000} defaultValue={event?.radiusM} />
        </div>
      </FormSection>
    </ActionForm>
  );
}
