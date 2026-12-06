// Validasi tahun ajaran, jurusan, kelas, dan mapel (iterasi 4: I4-02 sampai I4-04).
// Dipakai di Server Action, jadi tetap berlaku walaupun validasi di browser dilewati.
import { z } from "zod";
import { GRADES, MAX_BULK_CLASSES, academicYearName, formatDay, normalizeName } from "#lib/academic.js";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());

const date = (label: string) =>
  z
    .string({ error: `${label} wajib diisi.` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi.`)
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} tidak valid.`);

const requiredId = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ error: `${label} wajib dipilih.` })
      .int()
      .positive(`${label} wajib dipilih.`),
  );

const optionalId = z.preprocess(emptyToUndefined, z.coerce.number().int().positive("Pilihan tidak valid.").optional());

// ---------- Tahun ajaran dan semester (I4-02) ----------

export const yearDatesSchema = z.object({
  startDate: date("Tanggal mulai tahun ajaran"),
  endDate: date("Tanggal selesai tahun ajaran"),
  sem1Start: date("Tanggal mulai semester Ganjil"),
  sem1End: date("Tanggal selesai semester Ganjil"),
  sem2Start: date("Tanggal mulai semester Genap"),
  sem2End: date("Tanggal selesai semester Genap"),
});

export type YearDates = z.infer<typeof yearDatesSchema>;

/**
 * Aturan tanggal tahun ajaran: dimulai di tahun mulai dan selesai di tahun berikutnya, semester
 * Ganjil sebelum Genap, dan kedua semester berada di dalam rentang tahun ajaran.
 * Mengembalikan daftar `[isian, pesan]`; kosong jika semuanya benar.
 */
export function yearDateIssues(startYear: number, v: YearDates): [keyof YearDates, string][] {
  const name = academicYearName(startYear);
  const issues: [keyof YearDates, string][] = [];
  if (!v.startDate.startsWith(`${startYear}-`))
    issues.push(["startDate", `Tahun ajaran ${name} harus dimulai pada tahun ${startYear}.`]);
  if (!v.endDate.startsWith(`${startYear + 1}-`))
    issues.push(["endDate", `Tahun ajaran ${name} harus selesai pada tahun ${startYear + 1}.`]);
  if (v.sem1End < v.sem1Start) issues.push(["sem1End", "Tanggal selesai semester Ganjil tidak boleh sebelum tanggal mulainya."]);
  if (v.sem2End < v.sem2Start) issues.push(["sem2End", "Tanggal selesai semester Genap tidak boleh sebelum tanggal mulainya."]);
  if (v.sem2Start <= v.sem1End)
    issues.push(["sem2Start", `Semester Genap harus dimulai setelah semester Ganjil selesai (${formatDay(v.sem1End)}).`]);
  if (v.sem1Start < v.startDate)
    issues.push(["sem1Start", `Semester Ganjil harus berada di dalam tahun ajaran, yang dimulai ${formatDay(v.startDate)}.`]);
  if (v.sem2End > v.endDate)
    issues.push(["sem2End", `Semester Genap harus berada di dalam tahun ajaran, yang selesai ${formatDay(v.endDate)}.`]);
  return issues;
}

export const academicYearCreateSchema = yearDatesSchema
  .extend({
    startYear: z.coerce
      .number({ error: "Tahun mulai wajib dipilih." })
      .int("Tahun mulai wajib dipilih.")
      .min(2000, "Tahun mulai tidak valid.")
      .max(2100, "Tahun mulai tidak valid."),
  })
  .superRefine((v, ctx) => {
    for (const [path, message] of yearDateIssues(v.startYear, v)) ctx.addIssue({ code: "custom", path: [path], message });
  });

// ---------- Jurusan dan kelas (I4-03) ----------

export const majorSchema = z.object({
  code: z
    .string({ error: "Kode jurusan wajib diisi." })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, "Kode jurusan 2-10 huruf atau angka tanpa spasi, contoh RPL."),
  name: z
    .string({ error: "Nama jurusan wajib diisi." })
    .trim()
    .transform(normalizeName)
    .pipe(z.string().min(3, "Nama jurusan minimal 3 karakter.").max(100, "Nama jurusan maksimal 100 karakter.")),
});

const grade = z.coerce
  .number({ error: "Tingkat wajib dipilih." })
  .int("Tingkat wajib dipilih.")
  .refine((g) => (GRADES as readonly number[]).includes(g), "Tingkat wajib dipilih.");

const section = z.coerce
  .number({ error: "Nomor rombel wajib diisi." })
  .int("Nomor rombel harus bilangan bulat.")
  .min(1, "Nomor rombel minimal 1.")
  .max(99, "Nomor rombel maksimal 99.");

export const classSchema = z.object({
  academicYearId: requiredId("Tahun ajaran"),
  grade,
  majorId: requiredId("Jurusan"),
  section,
  name: z
    .string({ error: "Nama kelas wajib diisi." })
    .transform((v) => normalizeName(v).toUpperCase())
    .pipe(
      z
        .string()
        .min(1, "Nama kelas wajib diisi.")
        .max(30, "Nama kelas maksimal 30 karakter.")
        .regex(/^[A-Z0-9 .-]+$/, "Nama kelas hanya berisi huruf, angka, spasi, titik, atau tanda hubung. Contoh: XI RPL 1."),
    ),
  homeroomTeacherId: optionalId,
});

export const classBulkSchema = z.object({
  academicYearId: requiredId("Tahun ajaran"),
  grade,
  majorId: requiredId("Jurusan"),
  count: z.coerce
    .number({ error: "Jumlah rombel wajib diisi." })
    .int("Jumlah rombel harus bilangan bulat.")
    .min(1, "Jumlah rombel minimal 1.")
    .max(MAX_BULK_CLASSES, `Jumlah rombel maksimal ${MAX_BULK_CLASSES}.`),
});

// ---------- Mata pelajaran (I4-04) ----------

export const SUBJECT_GROUP_LABEL = { UMUM: "Umum", KEJURUAN: "Kejuruan" } as const;

export const subjectSchema = z.object({
  name: z
    .string({ error: "Nama mapel wajib diisi." })
    .transform(normalizeName)
    .pipe(z.string().min(2, "Nama mapel minimal 2 karakter.").max(100, "Nama mapel maksimal 100 karakter.")),
  code: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9.-]{1,20}$/, "Kode mapel 1-20 huruf, angka, titik, atau tanda hubung tanpa spasi.")
      .optional(),
  ),
  group: z.enum(["UMUM", "KEJURUAN"], { error: "Kelompok wajib dipilih." }),
  isActive: checkbox,
});
