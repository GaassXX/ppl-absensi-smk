"use client";

// Form siswa (I4-05): kelas dipilih dari daftar, ditambah NISN, jenis kelamin, dan angkatan.
// Kelas hanya dipilih saat menambah; setelah itu kelas diubah lewat "Pindah kelas" agar riwayat tetap utuh.
import { useState } from "react";
import { ActionForm, useFormContext } from "@/components/form/action-form";
import { FormSection, SelectField, TextField } from "@/components/form/fields";
import { formatDay } from "@/lib/academic";
import type { FormState } from "@/lib/forms";
import type { ClassChoiceGroup } from "./form-data";

type Student = { nis: string; nisn: string | null; name: string; gender: "L" | "P" | null; entryYear: number | null; parentId: number | null };

export const GENDER_OPTIONS = [
  { value: "L", label: "Laki-laki" },
  { value: "P", label: "Perempuan" },
];

export function StudentForm({
  action,
  student,
  classGroups,
  defaultClassId,
  defaultEntryYear,
  parentOptions,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  student?: Student;
  /** Hanya saat menambah siswa. */
  classGroups?: ClassChoiceGroup[];
  defaultClassId?: number;
  /** Angkatan awal saat menambah siswa. */
  defaultEntryYear?: number;
  parentOptions: { value: number; label: string }[];
}) {
  const isEdit = !!student;
  return (
    <ActionForm action={action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah siswa"}>
      <FormSection title="Data siswa">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="nis" label="NIS" inputMode="numeric" defaultValue={student?.nis} hint="NIS juga dipakai sebagai username login siswa." required />
          <TextField
            name="nisn"
            label="NISN (boleh kosong)"
            inputMode="numeric"
            maxLength={10}
            defaultValue={student?.nisn}
            hint="10 digit dari Dapodik. Bisa dilengkapi nanti."
          />
        </div>
        <TextField name="name" label="Nama lengkap" defaultValue={student?.name} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField name="gender" label="Jenis kelamin" placeholder="Pilih" options={GENDER_OPTIONS} defaultValue={student?.gender} />
          <TextField
            name="entryYear"
            label="Angkatan (tahun masuk)"
            type="number"
            inputMode="numeric"
            min={2000}
            max={2100}
            defaultValue={student ? student.entryYear : defaultEntryYear}
          />
        </div>
        <SelectField
          name="parentId"
          label="Orang tua / wali"
          placeholder="Belum dihubungkan"
          options={parentOptions}
          defaultValue={student?.parentId}
          hint="Akun orang tua dibuat lebih dulu di menu Orang Tua."
        />
      </FormSection>

      {classGroups && <ClassField groups={classGroups} defaultClassId={defaultClassId} />}

      <FormSection title={isEdit ? "Ganti password (opsional)" : "Akun login"}>
        <TextField
          name="password"
          label={isEdit ? "Password baru" : "Password awal (boleh kosong)"}
          type="password"
          autoComplete="new-password"
          hint={
            isEdit
              ? "Kosongkan jika password tidak diganti. Minimal 8 karakter."
              : "Kosongkan untuk memakai NIS sebagai password awal; siswa wajib menggantinya saat login pertama. Jika diisi, minimal 8 karakter."
          }
        />
      </FormSection>
    </ActionForm>
  );
}

function ClassField({ groups, defaultClassId }: { groups: ClassChoiceGroup[]; defaultClassId?: number }) {
  const { state } = useFormContext();
  const [classId, setClassId] = useState(state.values?.classId ?? (defaultClassId ? String(defaultClassId) : ""));
  const chosen = groups.flatMap((g) => g.options).find((c) => String(c.id) === classId);

  if (groups.length === 0) {
    return (
      <FormSection title="Kelas">
        <p className="text-base text-destructive">
          Belum ada kelas di tahun ajaran berjalan. Tambahkan kelas lebih dulu di menu <strong>Kelas</strong>.
        </p>
      </FormSection>
    );
  }
  return (
    <FormSection title="Kelas">
      <SelectField
        name="classId"
        label="Kelas"
        placeholder="Pilih kelas"
        groups={groups.map((g) => ({ label: g.label, options: g.options.map((c) => ({ value: c.id, label: c.name })) }))}
        defaultValue={defaultClassId}
        onChange={setClassId}
        hint={
          chosen
            ? `Siswa tercatat di ${chosen.name} (tahun ajaran ${chosen.yearName}) mulai ${formatDay(chosen.joinDate, { withWeekday: true })}.`
            : "Pindah kelas nanti dilakukan dari halaman siswa, supaya riwayat kelas tetap tercatat."
        }
      />
    </FormSection>
  );
}
