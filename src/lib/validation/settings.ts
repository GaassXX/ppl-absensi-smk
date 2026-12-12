import { z } from "zod";

const count = (label: string, max: number) =>
  z.coerce
    .number({ error: `${label} harus berupa angka.` })
    .int(`${label} harus bilangan bulat.`)
    .min(1, `${label} minimal 1.`)
    .max(max, `${label} maksimal ${max}.`);

/** MD-08: batas "siswa perlu perhatian" yang diatur Admin TU. */
export const attentionSchema = z.object({
  alpaMin: count("Batas alpa", 100),
  lateMin: count("Batas terlambat", 100),
  periodDays: z.coerce
    .number({ error: "Periode harus berupa angka." })
    .int("Periode harus bilangan bulat.")
    .min(7, "Periode minimal 7 hari.")
    .max(180, "Periode maksimal 180 hari."),
});

export type AttentionSettings = z.infer<typeof attentionSchema>;

export const DEFAULT_ATTENTION: AttentionSettings = { alpaMin: 3, lateMin: 5, periodDays: 30 };

/** PU-13: lama satu jam pelajaran (JP), dipakai tombol durasi di form jadwal. */
export const lessonSchema = z.object({
  lessonMinutes: z.coerce
    .number({ error: "Lama 1 JP harus berupa angka." })
    .int("Lama 1 JP harus bilangan bulat.")
    .min(20, "Lama 1 JP minimal 20 menit.")
    .max(90, "Lama 1 JP maksimal 90 menit."),
});

export type LessonSettings = z.infer<typeof lessonSchema>;

export const DEFAULT_LESSON: LessonSettings = { lessonMinutes: 45 };

/** I4-16: aturan lampiran surat izin dan surat dokter. */
export const attachmentSettingsSchema = z.object({
  sickNoteMinDays: z.coerce
    .number({ error: "Batas hari sakit harus berupa angka." })
    .int("Batas hari sakit harus bilangan bulat.")
    .min(1, "Batas hari sakit minimal 1.")
    .max(30, "Batas hari sakit maksimal 30."),
  keepSemesters: z.coerce
    .number({ error: "Masa simpan harus berupa angka." })
    .int("Masa simpan harus bilangan bulat.")
    .min(1, "Masa simpan minimal 1 semester.")
    .max(6, "Masa simpan maksimal 6 semester."),
});

export type AttachmentSettings = z.infer<typeof attachmentSettingsSchema>;

/** Surat dokter wajib untuk sakit 5 hari sekolah atau lebih (keputusan 3 Desember 2026). */
export const DEFAULT_ATTACHMENT_SETTINGS: AttachmentSettings = { sickNoteMinDays: 5, keepSemesters: 1 };

/**
 * Permintaan 13 Desember 2026: jendela absen selesai (absen pulang per pelajaran) diatur Admin TU, bukan file
 * environment. Dihitung dari panjang setiap pelajaran, jadi pelajaran yang lebih panjang otomatis dibuka lebih lambat.
 */
export const checkoutSchema = z.object({
  afterPercent: z.coerce
    .number({ error: "Bagian pelajaran harus berupa angka." })
    .int("Bagian pelajaran harus bilangan bulat.")
    .min(50, "Absen selesai paling cepat dibuka setelah 50% pelajaran.")
    .max(95, "Absen selesai paling lambat dibuka setelah 95% pelajaran."),
  graceMinutes: z.coerce
    .number({ error: "Tambahan waktu harus berupa angka." })
    .int("Tambahan waktu harus bilangan bulat.")
    .min(0, "Tambahan waktu minimal 0 menit.")
    .max(30, "Tambahan waktu maksimal 30 menit."),
});

export type CheckoutSettings = z.infer<typeof checkoutSchema>;

/** Dibuka setelah 2/3 pelajaran, ditutup 10 menit setelah pelajaran selesai (keputusan 4 November 2026). */
export const DEFAULT_CHECKOUT: CheckoutSettings = { afterPercent: 67, graceMinutes: 10 };

const clock = (label: string) =>
  z.string({ error: `${label} wajib diisi.` }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label}: format jam HH:MM, contoh 07:00.`);
const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/**
 * D-28: absen harian wali kelas. Absen pagi dibuka sejak sesi dibuka, terlambat setelah jam masuk ditambah batas
 * terlambat. Absen pulang dibuka sekian menit sebelum jam pulang dan ditutup seperti absen selesai per pelajaran.
 * Satu jam masuk dan jam pulang untuk semua kelas.
 */
export const dailySchema = z
  .object({
    startTime: clock("Jam masuk"),
    endTime: clock("Jam pulang"),
    checkoutMinutes: z.coerce
      .number({ error: "Waktu absen pulang harus berupa angka." })
      .int("Waktu absen pulang harus bilangan bulat.")
      .min(5, "Absen pulang paling cepat dibuka 5 menit sebelum jam pulang.")
      .max(120, "Absen pulang paling awal dibuka 120 menit sebelum jam pulang."),
  })
  .refine((v) => v.endTime > v.startTime, { path: ["endTime"], message: "Jam pulang harus setelah jam masuk." })
  .refine((v) => minutesOf(v.endTime) - minutesOf(v.startTime) > v.checkoutMinutes, {
    path: ["checkoutMinutes"],
    message: "Absen pulang harus dibuka setelah jam masuk.",
  });

export type DailySettings = z.infer<typeof dailySchema>;

export const DEFAULT_DAILY: DailySettings = { startTime: "07:00", endTime: "15:30", checkoutMinutes: 15 };
