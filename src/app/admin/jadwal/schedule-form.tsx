"use client";

// Form jadwal (I4-07): semester, kelas, dan mapel dipilih dari daftar. Kelas mengikuti tahun ajaran
// semester yang dipilih. Jadwal yang sudah dipakai sesi mengunci semester, kelas, dan mapelnya.
import { useState } from "react";
import { ActionForm, useFormContext } from "@/components/form/action-form";
import { FormSection, SelectField } from "@/components/form/fields";
import type { FormState } from "@/lib/forms";
import { DAY_LABELS } from "@/lib/schedule-time";
import type { ClassGroup, SemesterChoice } from "./form-data";
import { ScheduleTimeFields } from "./schedule-time-fields";

const DAY_OPTIONS = Object.entries(DAY_LABELS).map(([value, label]) => ({ value, label }));

export type ScheduleFormValues = {
  semesterId?: number;
  classId?: number;
  subjectId?: number;
  teacherId?: number;
  day?: number;
  startTime?: string;
  endTime?: string;
};

type Props = {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: ScheduleFormValues;
  semesters: SemesterChoice[];
  classesByYear: Record<number, ClassGroup[]>;
  subjects: { value: number; label: string }[];
  teachers: { value: number; label: string }[];
  /** Lama 1 JP dalam menit, dari menu Pengaturan (PU-13). */
  lessonMinutes: number;
  /** Alasan semester, kelas, dan mapel dikunci (jadwal sudah dipakai sesi). */
  locked?: string;
  isEdit?: boolean;
};

export function ScheduleForm(props: Props) {
  return (
    <ActionForm action={props.action} submitLabel={props.isEdit ? "Simpan perubahan" : "Tambah jadwal"}>
      <ScheduleFields {...props} />
    </ActionForm>
  );
}

function ScheduleFields({ initial, semesters, classesByYear, subjects, teachers, lessonMinutes, locked }: Props) {
  const { state } = useFormContext();
  const [semesterId, setSemesterId] = useState(state.values?.semesterId ?? (initial.semesterId ? String(initial.semesterId) : ""));
  const yearId = semesters.find((s) => String(s.value) === semesterId)?.yearId;
  const classGroups = yearId ? (classesByYear[yearId] ?? []) : [];

  return (
    <>
      <FormSection title="Pelajaran">
        {locked && (
          <>
            <input type="hidden" name="semesterId" value={initial.semesterId} />
            <input type="hidden" name="classId" value={initial.classId} />
            <input type="hidden" name="subjectId" value={initial.subjectId} />
            <p className="rounded-lg bg-muted p-3 text-sm">{locked}</p>
          </>
        )}
        <SelectField
          name={locked ? "semesterIdShown" : "semesterId"}
          label="Semester"
          placeholder="Pilih semester"
          options={semesters}
          defaultValue={initial.semesterId}
          disabled={!!locked}
          onChange={setSemesterId}
        />
        <SelectField
          // Pilihan kelas kembali kosong saat semester diganti ke tahun ajaran lain.
          key={`class-${yearId}`}
          name={locked ? "classIdShown" : "classId"}
          label="Kelas"
          placeholder={classGroups.length ? "Pilih kelas" : "Belum ada kelas di tahun ajaran ini"}
          groups={classGroups}
          defaultValue={initial.classId}
          disabled={!!locked}
          hint={!locked && yearId && classGroups.length === 0 ? "Tambahkan kelas untuk tahun ajaran ini di menu Kelas." : undefined}
        />
        <SelectField
          name={locked ? "subjectIdShown" : "subjectId"}
          label="Mata pelajaran"
          placeholder="Pilih mata pelajaran"
          options={subjects}
          defaultValue={initial.subjectId}
          disabled={!!locked}
          hint={locked ? undefined : "Mapel baru ditambahkan di menu Mapel."}
        />
        <SelectField
          name="teacherId"
          label="Guru"
          placeholder="Pilih guru"
          options={teachers}
          defaultValue={initial.teacherId}
          hint="Hanya guru dengan akun aktif yang bisa dipilih."
        />
      </FormSection>
      <FormSection title="Waktu">
        <SelectField name="day" label="Hari" placeholder="Pilih hari" options={DAY_OPTIONS} defaultValue={initial.day} />
        <ScheduleTimeFields defaultStart={initial.startTime} defaultEnd={initial.endTime} lessonMinutes={lessonMinutes} />
      </FormSection>
    </>
  );
}
