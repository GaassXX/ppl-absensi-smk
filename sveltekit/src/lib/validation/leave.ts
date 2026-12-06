import { z } from "zod";

const date = (label: string) =>
  z.string({ error: `${label} wajib diisi.` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi.`);

/** Pengajuan izin/sakit (FR-11). Rentang tanggal relatif terhadap "hari ini" dicek di server action. */
export const leaveSchema = z
  .object({
    type: z.enum(["IZIN", "SAKIT"], { error: "Pilih jenis pengajuan." }),
    dateFrom: date("Tanggal mulai"),
    dateTo: date("Tanggal selesai"),
    reason: z
      .string({ error: "Alasan wajib diisi." })
      .trim()
      .min(10, "Tuliskan alasan minimal 10 karakter.")
      .max(500, "Alasan maksimal 500 karakter."),
  })
  .refine((v) => v.dateTo >= v.dateFrom, { path: ["dateTo"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });

export const LEAVE_MAX_DAYS = 14;
export const LEAVE_MAX_BACKDATE_DAYS = 7;

/**
 * MD-06: dispensasi dibuat guru/wali kelas/Admin TU untuk satu atau banyak siswa yang mengikuti
 * kegiatan sekolah (lomba, OSIS, paskibra, PKL). Langsung disetujui.
 */
export const dispensationSchema = z
  .object({
    dateFrom: date("Tanggal mulai"),
    dateTo: date("Tanggal selesai"),
    reason: z
      .string({ error: "Keterangan kegiatan wajib diisi." })
      .trim()
      .min(5, "Tuliskan kegiatan minimal 5 karakter, misalnya: Lomba LKS tingkat kota.")
      .max(500, "Keterangan maksimal 500 karakter."),
    studentIds: z
      .array(z.coerce.number().int().positive(), { error: "Pilih minimal satu siswa." })
      .min(1, "Pilih minimal satu siswa.")
      .max(200, "Maksimal 200 siswa sekali simpan."),
  })
  .refine((v) => v.dateTo >= v.dateFrom, { path: ["dateTo"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });

/** Cukup untuk satu periode PKL (sekitar 6 bulan). */
export const DISPENSATION_MAX_DAYS = 186;
export const DISPENSATION_MAX_AHEAD_DAYS = 60;
