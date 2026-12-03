"use client";

// Form impor siswa dengan pratinjau isi file sebelum dikirim (PU-14, I4-05). Pratinjau memakai
// fungsi yang sama dengan Server Action, jadi kesalahan format sudah terlihat sebelum impor.
// NIS/NISN yang sudah terdaftar baru bisa diperiksa server saat impor.
import { useState } from "react";
import { ActionForm } from "@/components/form/action-form";
import { SelectField, TextField } from "@/components/form/fields";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDay } from "@/lib/academic";
import { parseStudentCsv, type ImportParseResult } from "@/lib/validation/student-import";
import { importStudents } from "./actions";
import type { ImportYear } from "./data";

const PREVIEW_ROWS = 50;
const PREVIEW_ERRORS = 10;

export function ImportStudentsForm({ years, defaultYearId, defaultClassId }: { years: ImportYear[]; defaultYearId: number; defaultClassId?: number }) {
  const [yearId, setYearId] = useState(String(defaultYearId));
  const [classId, setClassId] = useState(defaultClassId ? String(defaultClassId) : "");
  const [fileText, setFileText] = useState<string | null>(null);

  const year = years.find((y) => String(y.id) === yearId) ?? years[0];
  const classForAll = year.classes.find((c) => String(c.id) === classId) ?? null;
  const preview = fileText === null ? null : parseStudentCsv(fileText, { classForAll, classes: year.classes });
  const ready = preview?.ok && preview.errors.length === 0 && preview.rows.length > 0;

  return (
    // Tombol menyebut jumlah siswa dari pratinjau, supaya admin tahu persis apa yang akan disimpan.
    <ActionForm action={importStudents} submitLabel={ready ? `Impor ${preview.rows.length} siswa` : "Impor siswa"} pendingLabel="Mengimpor...">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="academicYearId"
          label="Tahun ajaran"
          options={years.map((y) => ({ value: y.id, label: y.name }))}
          defaultValue={defaultYearId}
          onChange={(v) => {
            setYearId(v);
            setClassId("");
          }}
          hint={`Siswa tercatat di kelasnya mulai ${formatDay(year.joinDate)}.`}
        />
        <SelectField
          // `key` agar pilihan kelas kembali kosong saat tahun ajaran diganti.
          key={year.id}
          name="classId"
          label="Kelas"
          placeholder="Banyak kelas (sesuai kolom kelas di file)"
          options={year.classes.map((c) => ({ value: c.id, label: c.name }))}
          defaultValue={year.id === defaultYearId ? defaultClassId : undefined}
          onChange={setClassId}
          hint={classForAll ? "Semua siswa di file masuk ke kelas ini; file cukup berisi kolom nis dan nama." : "File wajib punya kolom kelas."}
        />
      </div>
      <TextField
        name="file"
        label="File CSV"
        type="file"
        accept=".csv,text/csv"
        required
        onChange={async (e) => {
          const file = e.target.files?.[0];
          setFileText(file ? await file.text() : null);
        }}
      />
      {preview && <ImportPreview preview={preview} />}
    </ActionForm>
  );
}

function ImportPreview({ preview }: { preview: ImportParseResult }) {
  if (!preview.ok) {
    return (
      <p className="surface border-destructive/30 bg-destructive/5 p-3 text-base text-destructive" data-testid="import-preview">
        File belum bisa diimpor: {preview.fileError}
      </p>
    );
  }

  const { rows, errors } = preview;
  const perClass = new Map<string, number>();
  for (const r of rows) perClass.set(r.className, (perClass.get(r.className) ?? 0) + 1);
  const classSummary = [...perClass].map(([c, n]) => (perClass.size > 1 ? `${c} (${n})` : c)).join(", ");

  return (
    <section className="flex flex-col gap-3" aria-label="Pratinjau impor" data-testid="import-preview">
      <p className="text-base font-medium">
        Pratinjau: {rows.length} siswa {rows.length > 0 && <>ke kelas {classSummary}</>}
        {errors.length > 0 && <span className="text-destructive"> · {errors.length} baris salah</span>}
      </p>
      {errors.length > 0 && (
        <ul className="surface list-inside list-disc border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {errors.slice(0, PREVIEW_ERRORS).map((e) => (
            <li key={e}>{e}</li>
          ))}
          {errors.length > PREVIEW_ERRORS && <li>...dan {errors.length - PREVIEW_ERRORS} kesalahan lainnya.</li>}
          <li className="list-none pt-1 text-muted-foreground">Perbaiki file lalu pilih ulang. Jika diimpor sekarang, seluruh impor dibatalkan.</li>
        </ul>
      )}
      {rows.length > 0 && (
        <div className="surface max-h-80 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Baris</TableHead>
                <TableHead>NIS</TableHead>
                <TableHead>NISN</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>JK</TableHead>
                <TableHead>Kelas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, PREVIEW_ROWS).map((r) => (
                <TableRow key={r.line}>
                  <TableCell className="text-muted-foreground tabular-nums">{r.line}</TableCell>
                  <TableCell className="tabular-nums">{r.nis}</TableCell>
                  <TableCell className="tabular-nums">{r.nisn ?? "-"}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.gender ?? "-"}</TableCell>
                  <TableCell>{r.className}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {rows.length > PREVIEW_ROWS && <p className="text-sm text-muted-foreground">Menampilkan {PREVIEW_ROWS} baris pertama dari {rows.length}.</p>}
      <p className="text-sm text-muted-foreground">NIS dan NISN yang sudah terdaftar baru diperiksa saat tombol impor ditekan.</p>
    </section>
  );
}
