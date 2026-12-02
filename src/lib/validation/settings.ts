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
