"use client";

// Form kelas (I4-03). Admin memilih tingkat, jurusan, dan nomor rombel; nama "XI RPL 1" terisi
// otomatis dan tetap bisa diubah.
import { useState } from "react";
import { ActionForm, useFormContext } from "@/components/form/action-form";
import { FormSection, SelectField, TextField } from "@/components/form/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GRADES, classNameFor, gradeLabel } from "@/lib/academic";
import type { FormState } from "@/lib/forms";

type Option = { value: number; label: string };

export type ClassFormValues = {
  academicYearId: number;
  grade: number | null;
  majorId: number | null;
  section: number;
  name: string;
  homeroomTeacherId: number | null;
};

export function ClassForm({
  action,
  initial,
  years,
  majors,
  teachers,
  homeroomsByYear,
  lockYear,
  isEdit,
  returnTo,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: ClassFormValues;
  years: Option[];
  majors: { id: number; code: string; name: string }[];
  teachers: Option[];
  /** Per tahun ajaran: guru -> kelas yang sudah ia walikan (selain kelas ini). */
  homeroomsByYear: Record<number, Record<number, string[]>>;
  /** Alasan tahun ajaran tidak bisa diganti, misalnya kelas sudah punya siswa. */
  lockYear?: string;
  isEdit?: boolean;
  /** Halaman tujuan setelah simpan, misalnya "kenaikan:12" (kembali ke kenaikan kelas asal 12). */
  returnTo?: string;
}) {
  return (
    <ActionForm action={action} submitLabel={isEdit ? "Simpan perubahan" : "Tambah kelas"}>
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <ClassFields initial={initial} years={years} majors={majors} teachers={teachers} homeroomsByYear={homeroomsByYear} lockYear={lockYear} />
    </ActionForm>
  );
}

function ClassFields({
  initial,
  years,
  majors,
  teachers,
  homeroomsByYear,
  lockYear,
}: Omit<Parameters<typeof ClassForm>[0], "action" | "isEdit" | "returnTo">) {
  const { state } = useFormContext();
  const sent = state.values;
  const [yearId, setYearId] = useState(Number(sent?.academicYearId ?? initial.academicYearId));
  const [grade, setGrade] = useState(sent?.grade ?? (initial.grade ? String(initial.grade) : ""));
  const [majorId, setMajorId] = useState(sent?.majorId ?? (initial.majorId ? String(initial.majorId) : ""));
  const [section, setSection] = useState(sent?.section ?? String(initial.section));
  const [teacherId, setTeacherId] = useState(sent?.homeroomTeacherId ?? (initial.homeroomTeacherId ? String(initial.homeroomTeacherId) : ""));

  const autoName = (g: string, m: string, s: string) => {
    const major = majors.find((x) => String(x.id) === m);
    return g && major && /^\d+$/.test(s) && Number(s) > 0 ? classNameFor(Number(g), major.code, Number(s)) : "";
  };
  const [name, setName] = useState(sent?.name ?? initial.name);
  // Nama mengikuti pilihan selama admin belum mengetik nama sendiri.
  const [customName, setCustomName] = useState(() => name !== "" && name !== autoName(grade, majorId, section));
  const update = (g: string, m: string, s: string) => {
    if (!customName) setName(autoName(g, m, s));
  };

  const nameError = state.fieldErrors?.name?.[0];
  const otherClasses = teacherId ? (homeroomsByYear[yearId]?.[Number(teacherId)] ?? []) : [];
  const teacherName = teachers.find((t) => String(t.value) === teacherId)?.label.replace(/ \(.*\)$/, "");

  return (
    <>
      <FormSection title="Kelas">
        {lockYear ? (
          <>
            <input type="hidden" name="academicYearId" value={initial.academicYearId} />
            <SelectField
              name="academicYearIdShown"
              label="Tahun ajaran"
              options={years}
              defaultValue={initial.academicYearId}
              disabled
              hint={lockYear}
            />
          </>
        ) : (
          <SelectField
            name="academicYearId"
            label="Tahun ajaran"
            options={years}
            defaultValue={initial.academicYearId}
            onChange={(v) => setYearId(Number(v))}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            name="grade"
            label="Tingkat"
            placeholder="Pilih tingkat"
            options={GRADES.map((g) => ({ value: g, label: gradeLabel(g) }))}
            defaultValue={initial.grade}
            onChange={(v) => {
              setGrade(v);
              update(v, majorId, section);
            }}
          />
          <SelectField
            name="majorId"
            label="Jurusan"
            placeholder="Pilih jurusan"
            options={majors.map((m) => ({ value: m.id, label: `${m.code} - ${m.name}` }))}
            defaultValue={initial.majorId}
            onChange={(v) => {
              setMajorId(v);
              update(grade, v, section);
            }}
          />
          <TextField
            name="section"
            label="Nomor rombel"
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            defaultValue={initial.section}
            onChange={(e) => {
              setSection(e.target.value);
              update(grade, majorId, e.target.value);
            }}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Nama kelas</Label>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setCustomName(e.target.value !== "" && e.target.value !== autoName(grade, majorId, section));
            }}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? "name-error" : "name-hint"}
            placeholder="Contoh: XI RPL 1"
            maxLength={30}
            required
          />
          {nameError ? (
            <p id="name-error" className="text-sm text-destructive">
              {nameError}
            </p>
          ) : (
            <p id="name-hint" className="text-sm text-muted-foreground">
              {customName ? (
                <>
                  Nama diketik sendiri.{" "}
                  <button
                    type="button"
                    className="font-medium text-primary underline underline-offset-4"
                    onClick={() => {
                      setCustomName(false);
                      setName(autoName(grade, majorId, section));
                    }}
                  >
                    Kembalikan ke nama otomatis
                  </button>
                </>
              ) : (
                "Terisi otomatis dari tingkat, jurusan, dan nomor rombel. Boleh diubah."
              )}
            </p>
          )}
        </div>
      </FormSection>

      <FormSection title="Wali kelas">
        <SelectField
          name="homeroomTeacherId"
          label="Wali kelas"
          placeholder="Belum ada wali kelas"
          options={teachers}
          defaultValue={initial.homeroomTeacherId}
          onChange={setTeacherId}
          hint={
            otherClasses.length > 0
              ? `${teacherName} sudah menjadi wali kelas ${otherClasses.join(", ")} di tahun ajaran ini. Satu guru boleh mewalikan lebih dari satu kelas.`
              : "Wali kelas melihat rekap kehadiran kelasnya dan mengonfirmasi izin/sakit siswa. Bisa diatur nanti."
          }
        />
      </FormSection>
    </>
  );
}
