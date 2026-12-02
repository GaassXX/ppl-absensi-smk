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
