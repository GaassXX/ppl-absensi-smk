"use client";

// Tambah beberapa kelas sekaligus (I4-03): pilih tingkat, jurusan, dan jumlah rombel.
import { useState } from "react";
import { ActionForm, useFormContext } from "@/components/form/action-form";
import { FormSection, SelectField, TextField } from "@/components/form/fields";
import { GRADES, MAX_BULK_CLASSES, classNameFor, classNameKey, gradeLabel } from "@/lib/academic";
import type { FormState } from "@/lib/forms";

export function BulkClassForm({
  action,
  yearId,
  years,
  majors,
  existingByYear,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  yearId: number;
  years: { value: number; label: string }[];
  majors: { id: number; code: string; name: string }[];
  /** Nama kelas yang sudah ada per tahun ajaran. */
  existingByYear: Record<number, string[]>;
}) {
  return (
    <ActionForm action={action} submitLabel="Tambah kelas">
      <BulkFields yearId={yearId} years={years} majors={majors} existingByYear={existingByYear} />
    </ActionForm>
  );
}

function BulkFields({ yearId: initialYear, years, majors, existingByYear }: Omit<Parameters<typeof BulkClassForm>[0], "action">) {
  const { state } = useFormContext();
  const sent = state.values;
  const [yearId, setYearId] = useState(Number(sent?.academicYearId ?? initialYear));
  const [grade, setGrade] = useState(sent?.grade ?? "");
  const [majorId, setMajorId] = useState(sent?.majorId ?? (majors.length === 1 ? String(majors[0].id) : ""));
  const [count, setCount] = useState(sent?.count ?? "1");

  const major = majors.find((m) => String(m.id) === majorId);
  const n = Number(count);
  const valid = grade !== "" && !!major && Number.isInteger(n) && n >= 1 && n <= MAX_BULK_CLASSES;
  const taken = new Set((existingByYear[yearId] ?? []).map(classNameKey));
  const planned = valid ? Array.from({ length: n }, (_, i) => classNameFor(Number(grade), major.code, i + 1)) : [];
  const fresh = planned.filter((name) => !taken.has(classNameKey(name)));
  const skipped = planned.filter((name) => taken.has(classNameKey(name)));

  return (
    <>
      <FormSection title="Kelas yang ditambahkan">
        <SelectField name="academicYearId" label="Tahun ajaran" options={years} defaultValue={initialYear} onChange={(v) => setYearId(Number(v))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            name="grade"
            label="Tingkat"
            placeholder="Pilih tingkat"
            options={GRADES.map((g) => ({ value: g, label: gradeLabel(g) }))}
            onChange={setGrade}
          />
          <SelectField
            name="majorId"
            label="Jurusan"
            placeholder="Pilih jurusan"
            options={majors.map((m) => ({ value: m.id, label: `${m.code} - ${m.name}` }))}
            defaultValue={majors.length === 1 ? majors[0].id : undefined}
            onChange={setMajorId}
          />
          <TextField
            name="count"
            label="Jumlah rombel"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_BULK_CLASSES}
            defaultValue={1}
            onChange={(e) => setCount(e.target.value)}
            required
          />
        </div>
        <p className="-mt-2 text-sm text-muted-foreground">Contoh: tingkat X, jurusan RPL, 3 rombel berarti X RPL 1, X RPL 2, dan X RPL 3.</p>
      </FormSection>

      <section className="surface flex flex-col gap-2 p-5" aria-live="polite" data-testid="bulk-preview">
        <h2 className="font-semibold">Pratinjau</h2>
        {!valid ? (
          <p className="text-muted-foreground">Pilih tingkat, jurusan, dan jumlah rombel untuk melihat kelas yang akan dibuat.</p>
        ) : (
          <>
            {fresh.length > 0 ? (
              <p>
                Akan dibuat <strong>{fresh.length} kelas</strong>: {fresh.join(", ")}.
              </p>
            ) : (
              <p className="text-destructive">Semua kelas ini sudah ada. Tidak ada kelas baru yang akan dibuat.</p>
            )}
            {skipped.length > 0 && <p className="text-sm text-muted-foreground">Sudah ada sehingga dilewati: {skipped.join(", ")}.</p>}
            <p className="text-sm text-muted-foreground">Wali kelas diatur setelahnya di daftar kelas.</p>
          </>
        )}
      </section>
    </>
  );
}
