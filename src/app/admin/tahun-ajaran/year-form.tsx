"use client";

// Form tahun ajaran (I4-02). Admin cukup memilih tahun mulai; nama dan usulan tanggal terisi otomatis.
import { useState } from "react";
import { ActionForm, useFormContext } from "@/components/form/action-form";
import { FormSection, SelectField, TextField } from "@/components/form/fields";
import { academicYearName, defaultYearDates } from "@/lib/academic";
import type { FormState } from "@/lib/forms";

export type YearFormDates = { startDate: string; endDate: string; sem1Start: string; sem1End: string; sem2Start: string; sem2End: string };

function suggestedDates(startYear: number): YearFormDates {
  const d = defaultYearDates(startYear);
  return {
    startDate: d.startDate,
    endDate: d.endDate,
    sem1Start: d.semesters[0].startDate,
    sem1End: d.semesters[0].endDate,
    sem2Start: d.semesters[1].startDate,
    sem2End: d.semesters[1].endDate,
  };
}

export function AcademicYearForm({
  action,
  startYear,
  startYearOptions,
  dates,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  startYear: number;
  /** Hanya saat menambah: tahun mulai yang bisa dipilih. Saat mengubah, tahun mulai tetap. */
  startYearOptions?: number[];
  /** Tanggal tersimpan (saat mengubah). Saat menambah, tanggal diusulkan dari tahun mulai. */
  dates?: YearFormDates;
}) {
  return (
    <ActionForm action={action} submitLabel={startYearOptions ? "Tambah tahun ajaran" : "Simpan perubahan"}>
      <YearFields startYear={startYear} startYearOptions={startYearOptions} dates={dates} />
    </ActionForm>
  );
}

function YearFields({ startYear: initialYear, startYearOptions, dates }: { startYear: number; startYearOptions?: number[]; dates?: YearFormDates }) {
  const { state } = useFormContext();
  const [startYear, setStartYear] = useState(() => Number(state.values?.startYear ?? initialYear));
  const value = dates && startYear === initialYear ? dates : suggestedDates(startYear);

  return (
    <>
      <FormSection title="Tahun ajaran">
        {startYearOptions && (
          <SelectField
            name="startYear"
            label="Tahun mulai"
            options={startYearOptions.map((y) => ({ value: y, label: String(y) }))}
            defaultValue={initialYear}
            onChange={(v) => setStartYear(Number(v))}
            hint="Tanggal di bawah ikut menyesuaikan saat tahun mulai diganti."
          />
        )}
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Nama tahun ajaran</p>
          <p className="text-lg font-semibold" data-testid="year-name">
            {academicYearName(startYear)}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="startDate" label="Berlaku dari" type="date" defaultValue={value.startDate} required />
          <TextField name="endDate" label="Sampai" type="date" defaultValue={value.endDate} required />
        </div>
        <p className="-mt-2 text-sm text-muted-foreground">
          Biasanya 1 Juli sampai 30 Juni. Selama rentang ini siswa tetap tercatat di kelasnya, termasuk saat libur semester.
        </p>
      </FormSection>

      <FormSection title="Semester Ganjil">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="sem1Start" label="Mulai" type="date" defaultValue={value.sem1Start} required />
          <TextField name="sem1End" label="Selesai" type="date" defaultValue={value.sem1End} required />
        </div>
      </FormSection>

      <FormSection title="Semester Genap">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="sem2Start" label="Mulai" type="date" defaultValue={value.sem2Start} required />
          <TextField name="sem2End" label="Selesai" type="date" defaultValue={value.sem2End} required />
        </div>
      </FormSection>

      <p className="text-sm text-muted-foreground">
        Sesuaikan tanggal semester dengan kalender pendidikan provinsi. Guru hanya bisa membuka sesi pelajaran di dalam rentang semester, dan
        jadwal pelajaran disusun per semester.
      </p>
    </>
  );
}
