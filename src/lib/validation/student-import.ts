// Membaca file CSV impor siswa (S1-11, PU-14, I4-05). Fungsi murni tanpa database, dipakai di dua
// tempat: pratinjau di browser sebelum dikirim, dan Server Action sebelum menyimpan.
// Pemeriksaan yang butuh database (NIS/NISN sudah terdaftar) dilakukan di Server Action.
import { parseCsv } from "#lib/csv.js";
import { classNameKey } from "#lib/academic.js";
import { studentImportRowSchema } from "./master-data";

export const IMPORT_MAX_ROWS = 1000;
const CLASSES_SHOWN = 8;

/** Kelas tujuan impor. `defaultEntryYear` dipakai jika file tidak punya kolom angkatan. */
export type ImportClass = { id: number; name: string; defaultEntryYear: number | null };

export type ImportRow = {
  line: number;
  nis: string;
  nisn: string | null;
  name: string;
  gender: "L" | "P" | null;
  entryYear: number | null;
  classId: number;
  className: string;
};

export type ImportParseResult =
  /** File tidak bisa dibaca sama sekali (judul kolom salah, kosong, terlalu banyak baris). */
  { ok: false; fileError: string } | { ok: true; rows: ImportRow[]; errors: string[] };

/** "L", "Laki-laki", "p", "Perempuan" -> "L"/"P". Kosong tetap kosong; selain itu dikembalikan apa adanya agar ditolak. */
function normalizeGender(value: string) {
  const v = value.trim().toUpperCase();
  if (v === "") return "";
  if (v === "L" || v.startsWith("LAKI")) return "L";
  if (v === "P" || v.startsWith("PEREMPUAN") || v === "PR") return "P";
  return value;
}

function availableClasses(classes: ImportClass[]) {
  const names = classes.map((c) => c.name);
  const shown = names.slice(0, CLASSES_SHOWN).join(", ");
  return names.length > CLASSES_SHOWN ? `${shown}, dan ${names.length - CLASSES_SHOWN} lainnya` : shown;
}

/**
 * Membaca isi file CSV. Kolom wajib: `nis`, `nama`. Kolom opsional: `nisn`, `jk` (L/P), `angkatan`.
 * - `classForAll` diisi: semua siswa masuk kelas itu. Kolom `kelas` di file boleh ada, tetapi isinya
 *   harus sama (atau kosong), supaya salah memilih file tidak memasukkan siswa ke kelas yang salah.
 * - `classForAll` kosong: file wajib punya kolom `kelas`, dicocokkan ke `classes` tanpa memedulikan
 *   spasi dan huruf besar ("xi rpl1" cocok dengan "XI RPL 1").
 */
export function parseStudentCsv(
  text: string,
  { classForAll, classes }: { classForAll?: ImportClass | null; classes: ImportClass[] },
): ImportParseResult {
  const rows = parseCsv(text);
  const header = rows.shift()?.map((h) => h.trim().toLowerCase());
  const index = (name: string) => header?.indexOf(name) ?? -1;
  const col = {
    nis: index("nis"),
    nama: index("nama"),
    kelas: index("kelas"),
    nisn: index("nisn"),
    jk: index("jk"),
    angkatan: index("angkatan"),
  };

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

  const byKey = new Map(classes.map((c) => [classNameKey(c.name), c]));
  const errors: string[] = [];
  const result: ImportRow[] = [];
  const seenNis = new Map<string, number>();
  const seenNisn = new Map<string, number>();
  const cell = (row: string[], i: number) => (i >= 0 ? (row[i] ?? "").trim() : "");

  rows.forEach((row, i) => {
    const line = i + 2; // +1 judul kolom, +1 karena baris dihitung dari 1
    const fileClass = cell(row, col.kelas);

    let target: ImportClass | undefined;
    if (classForAll) {
      if (fileClass && classNameKey(fileClass) !== classNameKey(classForAll.name)) {
        errors.push(`Baris ${line}: kelas ${fileClass} berbeda dengan kelas yang dipilih (${classForAll.name}).`);
        return;
      }
      target = classForAll;
    } else {
      if (!fileClass) {
        errors.push(`Baris ${line}: Kelas wajib diisi.`);
        return;
      }
      target = byKey.get(classNameKey(fileClass));
      if (!target) {
        errors.push(`Baris ${line}: kelas "${fileClass}" tidak ada. Kelas yang tersedia: ${availableClasses(classes)}.`);
        return;
      }
    }

    const parsed = studentImportRowSchema.safeParse({
      nis: cell(row, col.nis),
      name: cell(row, col.nama),
      nisn: cell(row, col.nisn),
      gender: normalizeGender(cell(row, col.jk)),
      entryYear: cell(row, col.angkatan),
    });
    if (!parsed.success) {
      errors.push(`Baris ${line}: ${parsed.error.issues.map((issue) => issue.message).join(" ")}`);
      return;
    }
    const data = parsed.data;

    const firstNis = seenNis.get(data.nis);
    if (firstNis) {
      errors.push(`Baris ${line}: NIS ${data.nis} sama dengan baris ${firstNis}.`);
      return;
    }
    const firstNisn = data.nisn ? seenNisn.get(data.nisn) : undefined;
    if (firstNisn) {
      errors.push(`Baris ${line}: NISN ${data.nisn} sama dengan baris ${firstNisn}.`);
      return;
    }
    seenNis.set(data.nis, line);
    if (data.nisn) seenNisn.set(data.nisn, line);
    result.push({
      line,
      nis: data.nis,
      nisn: data.nisn ?? null,
      name: data.name,
      gender: data.gender ?? null,
      entryYear: data.entryYear ?? target.defaultEntryYear,
      classId: target.id,
      className: target.name,
    });
  });

  return { ok: true, rows: result, errors };
}
