// Skema validasi data master (FR-02, FR-17). Dipakai di Server Action, jadi validasi
// tetap berlaku walaupun validasi di browser dilewati.
import { z } from "zod";

/** String kosong dari form dianggap tidak diisi. */
const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const name = z
  .string({ error: "Nama wajib diisi." })
  .trim()
  .min(3, "Nama minimal 3 karakter.")
  .max(100, "Nama maksimal 100 karakter.");

const username = z
  .string({ error: "Username wajib diisi." })
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,50}$/, "Username 3-50 karakter, hanya huruf kecil, angka, titik, atau garis bawah.");

/** Aturan password baru, sama untuk form admin dan ganti password sendiri (PU-12). */
export const password = z
  .string({ error: "Password wajib diisi." })
  .min(8, "Password minimal 8 karakter.")
  .max(100, "Password maksimal 100 karakter.");

const optionalPassword = z.preprocess(emptyToUndefined, password.optional());

const nis = z
  .string({ error: "NIS wajib diisi." })
  .trim()
  .regex(/^\d{4,20}$/, "NIS hanya berisi angka, 4-20 digit.");

/** NISN 10 digit (Dapodik). Boleh dikosongkan dulu (I4-05). */
export const nisn = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .regex(/^\d{10}$/, "NISN harus 10 digit angka. Kosongkan jika belum ada.")
    .optional(),
);

export const gender = z.preprocess(emptyToUndefined, z.enum(["L", "P"], { error: "Pilih L atau P." }).optional());

export const entryYear = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number({ error: "Angkatan berupa tahun, contoh 2026." })
    .int("Angkatan berupa tahun, contoh 2026.")
    .min(2000, "Angkatan tidak valid.")
    .max(2100, "Angkatan tidak valid.")
    .optional(),
);

const nip = z
  .string({ error: "NIP wajib diisi." })
  .trim()
  .regex(/^\d{8,30}$/, "NIP hanya berisi angka, 8-30 digit.");

const optionalId = z.preprocess(emptyToUndefined, z.coerce.number().int().positive("Pilihan tidak valid.").optional());

const requiredId = (label: string) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ error: `${label} wajib dipilih.` })
      .int()
      .positive(`${label} wajib dipilih.`),
  );

const time = z.string({ error: "Jam wajib diisi." }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam HH:MM, contoh 07:30.");

// ---------- Siswa (I4-05) ----------

const studentBase = z.object({ nis, nisn, name, gender, entryYear, parentId: optionalId });

/** Satu baris file impor siswa (S1-11, PU-14, I4-05). Kelas dicocokkan terpisah. */
export const studentImportRowSchema = z.object({ nis, nisn, name, gender, entryYear });

/** Password awal boleh dikosongkan: NIS dipakai sebagai password awal dan wajib diganti saat login pertama (D-02). */
export const studentCreateSchema = studentBase.extend({ classId: requiredId("Kelas"), password: optionalPassword });

export const studentUpdateSchema = studentBase.extend({ password: optionalPassword });

const isoDay = (label: string) =>
  z
    .string({ error: `${label} wajib diisi.` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi.`)
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} tidak valid.`);

/** Pindah kelas mulai tanggal tertentu. */
export const studentMoveSchema = z.object({ classId: requiredId("Kelas tujuan"), date: isoDay("Tanggal mulai") });

export const STUDENT_STATUS_LABEL = { AKTIF: "Aktif", LULUS: "Lulus", PINDAH: "Pindah sekolah", KELUAR: "Keluar" } as const;

/** Keluar, pindah sekolah, atau lulus pada tanggal tertentu (hari terakhir di sekolah). */
export const studentExitSchema = z.object({
  status: z.enum(["LULUS", "PINDAH", "KELUAR"], { error: "Pilih status." }),
  date: isoDay("Tanggal"),
});

// ---------- Guru ----------

export const teacherCreateSchema = z.object({
  nip,
  name,
  username,
  password,
});

export const teacherUpdateSchema = teacherCreateSchema.extend({ password: optionalPassword });

// ---------- Orang tua ----------

export const parentCreateSchema = z.object({
  name,
  username,
  password,
});

export const parentUpdateSchema = parentCreateSchema.extend({ password: optionalPassword });

// ---------- Jadwal (I4-07) ----------

export const scheduleSchema = z
  .object({
    semesterId: requiredId("Semester"),
    classId: requiredId("Kelas"),
    subjectId: requiredId("Mata pelajaran"),
    teacherId: requiredId("Guru"),
    day: z.coerce.number({ error: "Hari wajib dipilih." }).int().min(1, "Hari wajib dipilih.").max(7, "Hari tidak valid."),
    startTime: time,
    endTime: time,
  })
  .refine((v) => v.endTime > v.startTime, {
    path: ["endTime"],
    message: "Jam selesai harus setelah jam mulai.",
  });

// ---------- Lokasi sekolah ----------

const coordinate = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim().replace(",", ".") : v),
    z.coerce
      .number({ error: `${label} harus berupa angka.` })
      .min(min, `${label} harus antara ${min} dan ${max}.`)
      .max(max, `${label} harus antara ${min} dan ${max}.`),
  );

export const locationSchema = z.object({
  name,
  latitude: coordinate("Latitude", -90, 90),
  longitude: coordinate("Longitude", -180, 180),
  radiusM: z.coerce
    .number({ error: "Radius harus berupa angka." })
    .int("Radius harus bilangan bulat.")
    .min(20, "Radius minimal 20 meter.")
    .max(2000, "Radius maksimal 2000 meter."),
  isActive: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

// ---------- Guru BK (MD-08) ----------

export const counselorCreateSchema = teacherCreateSchema;
export const counselorUpdateSchema = teacherUpdateSchema;
