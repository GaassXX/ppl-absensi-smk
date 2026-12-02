// Membaca file CSV impor siswa (S1-11, PU-14). Fungsi murni tanpa database, dipakai di dua
// tempat: pratinjau di browser sebelum dikirim, dan Server Action sebelum menyimpan.
// Pemeriksaan yang butuh database (NIS sudah terdaftar) dilakukan di Server Action.
import { parseCsv } from "@/lib/csv";
import { studentCreateSchema } from "./master-data";

const rowSchema = studentCreateSchema.pick({ nis: true, name: true, className: true });
const classSchema = studentCreateSchema.shape.className;

export const IMPORT_MAX_ROWS = 1000;

export type ImportRow = { line: number; nis: string; name: string; className: string };

export type ImportParseResult =
  /** File tidak bisa dibaca sama sekali (judul kolom salah, kosong, terlalu banyak baris). */
  | { ok: false; fileError: string }
  | { ok: true; rows: ImportRow[]; errors: string[] };

/** Menyeragamkan nama kelas seperti form siswa ("x rpl  1" -> "X RPL 1"), atau `null` jika tidak valid. */
export function normalizeClassName(value: string) {
  const parsed = classSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * Membaca isi file CSV.
 * - `classForAll` diisi: semua siswa masuk kelas itu. Kolom `kelas` di file boleh ada, tetapi isinya
 *   harus sama (atau kosong), supaya salah memilih file tidak memasukkan siswa ke kelas yang salah.
 * - `classForAll` kosong: file wajib punya kolom `kelas` (impor banyak kelas sekaligus).
 */
export function parseStudentCsv(text: string, classForAll?: string | null): ImportParseResult {
  const rows = parseCsv(text);
  const header = rows.shift()?.map((h) => h.trim().toLowerCase());
  const col = { nis: header?.indexOf("nis") ?? -1, nama: header?.indexOf("nama") ?? -1, kelas: header?.indexOf("kelas") ?? -1 };

  if (col.nis < 0 || col.nama < 0) {
    return {
      ok: false,
      fileError: classForAll
        ? "Baris pertama harus berisi judul kolom: nis, nama."
        : "Baris pertama harus berisi judul kolom: nis, nama, kelas.",
    };
  }
  if (!classForAll && col.kelas < 0) {
    return { ok: false, fileError: "File tidak punya kolom kelas. Pilih kelas di atas, atau tambahkan kolom kelas di file." };
  }
  if (rows.length === 0) return { ok: false, fileError: "File tidak berisi data siswa." };
  if (rows.length > IMPORT_MAX_ROWS) return { ok: false, fileError: `Maksimal ${IMPORT_MAX_ROWS} siswa per impor.` };

  const errors: string[] = [];
  const result: ImportRow[] = [];
  const seen = new Map<string, number>();

  rows.forEach((row, i) => {
    const line = i + 2; // +1 judul kolom, +1 karena baris dihitung dari 1
    const fileClass = col.kelas >= 0 ? (row[col.kelas] ?? "").trim() : "";

    if (classForAll && fileClass && normalizeClassName(fileClass) !== classForAll) {
      errors.push(`Baris ${line}: kelas ${fileClass} berbeda dengan kelas yang dipilih (${classForAll}).`);
      return;
    }

    const parsed = rowSchema.safeParse({
      nis: row[col.nis] ?? "",
      name: row[col.nama] ?? "",
      className: classForAll || fileClass,
    });
    if (!parsed.success) {
      errors.push(`Baris ${line}: ${parsed.error.issues.map((issue) => issue.message).join(" ")}`);
      return;
    }

    const firstLine = seen.get(parsed.data.nis);
    if (firstLine) {
      errors.push(`Baris ${line}: NIS ${parsed.data.nis} sama dengan baris ${firstLine}.`);
      return;
    }
    seen.set(parsed.data.nis, line);
    result.push({ line, ...parsed.data });
  });

  return { ok: true, rows: result, errors };
}
