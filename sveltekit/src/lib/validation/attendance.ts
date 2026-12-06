import { z } from "zod";

/** MD-01: absen manual oleh guru saat QR Code/HP/GPS siswa bermasalah. */
export const manualAttendanceSchema = z.object({
  status: z.enum(["HADIR", "TERLAMBAT"], { error: "Pilih status kehadiran." }),
  reason: z
    .string({ error: "Alasan wajib diisi." })
    .trim()
    .min(5, "Tuliskan alasan minimal 5 karakter, misalnya: HP siswa mati.")
    .max(200, "Alasan maksimal 200 karakter."),
});

/** MD-10: catatan tindak lanjut Guru BK. Tanggal relatif terhadap hari ini dicek di server action. */
export const counselingNoteSchema = z.object({
  date: z.string({ error: "Tanggal wajib diisi." }).regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi."),
  note: z
    .string({ error: "Catatan wajib diisi." })
    .trim()
    .min(5, "Catatan minimal 5 karakter.")
    .max(2000, "Catatan maksimal 2000 karakter."),
  status: z.enum(["DIPROSES", "SELESAI"], { error: "Pilih status." }),
});
