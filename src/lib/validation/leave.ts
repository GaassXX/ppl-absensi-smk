import { z } from "zod";
import { dateField, removeInvisible } from "./common.js";

/** Pengajuan izin/sakit (FR-11). Rentang tanggal relatif terhadap "hari ini" dicek di server action. */
export const leaveSchema = z
  .object({
    type: z.enum(["IZIN", "SAKIT"], { error: "Pilih jenis pengajuan." }),
    dateFrom: dateField("Tanggal mulai"),
    dateTo: dateField("Tanggal selesai"),
    reason: z
      .string({ error: "Alasan wajib diisi." })
      .overwrite(removeInvisible)
      .trim()
      .min(10, "Tuliskan alasan minimal 10 karakter.")
      .max(500, "Alasan maksimal 500 karakter."),
  })
  .refine((v) => v.dateTo >= v.dateFrom, { path: ["dateTo"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });

export const LEAVE_MAX_DAYS = 14;
export const LEAVE_MAX_BACKDATE_DAYS = 7;

/**
 * MD-06: dispensasi dibuat guru/wali kelas/Admin TU untuk satu atau banyak siswa yang mengikuti
 * kegiatan sekolah (lomba, OSIS, paskibra). Langsung disetujui. PKL punya jenis sendiri (D-27).
 */
export const dispensationSchema = z
  .object({
    dateFrom: dateField("Tanggal mulai"),
    dateTo: dateField("Tanggal selesai"),
    reason: z
      .string({ error: "Keterangan kegiatan wajib diisi." })
      .overwrite(removeInvisible)
      .trim()
      .min(5, "Tuliskan kegiatan minimal 5 karakter, misalnya: Lomba LKS tingkat kota.")
      .max(500, "Keterangan maksimal 500 karakter."),
    studentIds: z
      .array(z.coerce.number().int().positive(), { error: "Pilih minimal satu siswa." })
      .min(1, "Pilih minimal satu siswa.")
      .max(200, "Maksimal 200 siswa sekali simpan."),
  })
  .refine((v) => v.dateTo >= v.dateFrom, { path: ["dateTo"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });

/** Satu semester, untuk kegiatan panjang seperti latihan paskibra. PKL memakai menu PKL (D-27). */
export const DISPENSATION_MAX_DAYS = 186;
export const DISPENSATION_MAX_AHEAD_DAYS = 60;

/** D-25: catatan "izin tidak jelas" dari guru mapel untuk wali kelas. */
export const leaveConcernSchema = z.object({
  leaveId: z.coerce.number({ error: "Pengajuan tidak ditemukan." }).int().positive("Pengajuan tidak ditemukan."),
  note: z
    .string({ error: "Tuliskan apa yang tidak jelas." })
    .overwrite(removeInvisible)
    .trim()
    .min(5, "Tuliskan apa yang tidak jelas, minimal 5 karakter.")
    .max(300, "Catatan maksimal 300 karakter."),
});

/** D-27: PKL dibuat Admin TU untuk banyak siswa sekaligus. `place` disimpan di kolom `reason`. */
export const internshipSchema = z
  .object({
    dateFrom: dateField("Tanggal mulai"),
    dateTo: dateField("Tanggal selesai"),
    place: z
      .string({ error: "Tempat PKL wajib diisi." })
      .overwrite(removeInvisible)
      .trim()
      .min(3, "Tuliskan tempat PKL, misalnya: PT Maju Jaya, Bandung.")
      .max(200, "Tempat PKL maksimal 200 karakter."),
    studentIds: z
      .array(z.coerce.number().int().positive(), { error: "Pilih minimal satu siswa." })
      .min(1, "Pilih minimal satu siswa.")
      .max(200, "Maksimal 200 siswa sekali simpan."),
  })
  .refine((v) => v.dateTo >= v.dateFrom, { path: ["dateTo"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });

/** D-27: mengubah tanggal selesai PKL satu siswa, misalnya karena ditarik lebih awal atau diperpanjang. */
export const internshipEndSchema = z.object({
  leaveId: z.coerce.number({ error: "Data PKL tidak ditemukan." }).int().positive("Data PKL tidak ditemukan."),
  dateTo: dateField("Tanggal selesai"),
});

/** Satu tahun, cukup untuk PKL terpanjang. */
export const INTERNSHIP_MAX_DAYS = 366;
/** Tanggal mulai PKL paling lama sebulan lalu, supaya Admin TU masih bisa mencatat PKL yang terlambat diinput. */
export const INTERNSHIP_MAX_BACKDATE_DAYS = 31;
/** Tanggal mulai PKL paling jauh satu semester ke depan. */
export const INTERNSHIP_MAX_AHEAD_DAYS = 186;
