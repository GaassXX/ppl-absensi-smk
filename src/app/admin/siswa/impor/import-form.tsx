"use client";

// Form impor siswa dengan pratinjau isi file sebelum dikirim (PU-14). Pratinjau memakai
// fungsi yang sama dengan Server Action, jadi kesalahan format sudah terlihat sebelum impor.
// NIS yang sudah terdaftar baru bisa diperiksa server saat impor.
import { useState } from "react";
import { ActionForm } from "@/components/form/action-form";
import { TextField } from "@/components/form/fields";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { normalizeClassName, parseStudentCsv, type ImportParseResult } from "@/lib/validation/student-import";
import { importStudents } from "./actions";

const PREVIEW_ROWS = 50;
const PREVIEW_ERRORS = 10;

export function ImportStudentsForm({ classNames, defaultClass }: { classNames: string[]; defaultClass?: string }) {
  const [fileText, setFileText] = useState<string | null>(null);
  const [classInput, setClassInput] = useState(defaultClass ?? "");

  const classForAll = classInput.trim() ? normalizeClassName(classInput) : null;
  const preview = fileText === null ? null : parseStudentCsv(fileText, classForAll);
  const ready = preview?.ok && preview.errors.length === 0 && preview.rows.length > 0;

  return (
    <ActionForm action={importStudents} submitLabel={ready ? `Impor ${preview.rows.length} siswa` : "Impor siswa"}>
      <TextField
        name="className"
        label="Kelas"
        list="class-names"
        placeholder="X RPL 1"
        defaultValue={defaultClass}
        onChange={(e) => setClassInput(e.target.value)}
        hint="Semua siswa di file masuk ke kelas ini, jadi file cukup berisi kolom nis dan nama. Kosongkan jika file punya kolom kelas untuk banyak kelas sekaligus."
      />
      <datalist id="class-names">
        {classNames.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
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
      {preview && <ImportPreview preview={preview} classInvalid={!!classInput.trim() && !classForAll} />}
    </ActionForm>
  );
}

function ImportPreview({ preview, classInvalid }: { preview: ImportParseResult; classInvalid: boolean }) {
  if (classInvalid) return null; // pesan kelas tidak valid muncul dari server di kolom Kelas
  if (!preview.ok) {
    return (
      <p className="surface border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" data-testid="import-preview">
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
      <p className="text-sm font-medium">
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
                <TableHead>Nama</TableHead>
                <TableHead>Kelas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, PREVIEW_ROWS).map((r) => (
                <TableRow key={r.line}>
                  <TableCell className="text-muted-foreground tabular-nums">{r.line}</TableCell>
                  <TableCell className="font-mono">{r.nis}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.className}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {rows.length > PREVIEW_ROWS && (
        <p className="text-xs text-muted-foreground">Menampilkan {PREVIEW_ROWS} baris pertama dari {rows.length}.</p>
      )}
      <p className="text-xs text-muted-foreground">NIS yang sudah terdaftar baru diperiksa saat tombol impor ditekan.</p>
    </section>
  );
}
