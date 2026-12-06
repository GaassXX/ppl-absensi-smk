// Kalender sekolah (MD-07) dan sesi kegiatan (MD-09).
import { z } from "zod";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const date = (label: string) =>
  z.string({ error: `${label} wajib diisi.` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi.`);
const time = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam HH:MM, contoh 07:30.")
    .optional(),
);
const decimal = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : v.trim().replace(",", ".")) : v),
    z.coerce
      .number({ error: `${label} harus berupa angka.` })
      .min(min, `${label} harus antara ${min} dan ${max}.`)
      .max(max, `${label} harus antara ${min} dan ${max}.`)
      .optional(),
  );

export const EVENT_MAX_DAYS = 62;

export const eventSchema = z
  .object({
    name: z
      .string({ error: "Nama wajib diisi." })
      .trim()
      .min(3, "Nama minimal 3 karakter.")
      .max(100, "Nama maksimal 100 karakter."),
    type: z.enum(["LIBUR", "KEGIATAN"], { error: "Pilih jenis." }),
    dateFrom: date("Tanggal mulai"),
    dateTo: date("Tanggal selesai"),
    classIds: z.array(z.coerce.number().int().positive("Pilihan kelas tidak valid.")).max(500),
    teacherId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive("Pilihan tidak valid.").optional()),
    startTime: time,
    endTime: time,
    latitude: decimal("Latitude", -90, 90),
    longitude: decimal("Longitude", -180, 180),
    radiusM: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: "Radius harus berupa angka." })
        .int("Radius harus bilangan bulat.")
        .min(20, "Radius minimal 20 meter.")
        .max(5000, "Radius maksimal 5000 meter.")
        .optional(),
    ),
  })
  .superRefine((v, ctx) => {
    if (v.dateTo < v.dateFrom)
      ctx.addIssue({ code: "custom", path: ["dateTo"], message: "Tanggal selesai tidak boleh sebelum tanggal mulai." });
    const days = (Date.parse(v.dateTo) - Date.parse(v.dateFrom)) / 86_400_000 + 1;
    if (days > EVENT_MAX_DAYS)
      ctx.addIssue({ code: "custom", path: ["dateTo"], message: `Satu entri kalender maksimal ${EVENT_MAX_DAYS} hari.` });

    if (v.type === "LIBUR") return; // libur tidak punya sesi absensi; isian absensi diabaikan
    if (v.teacherId) {
      if (!v.startTime)
        ctx.addIssue({ code: "custom", path: ["startTime"], message: "Jam mulai wajib diisi jika kehadiran dicatat." });
      if (!v.endTime)
        ctx.addIssue({ code: "custom", path: ["endTime"], message: "Jam selesai wajib diisi jika kehadiran dicatat." });
      if (v.startTime && v.endTime && v.endTime <= v.startTime) {
        ctx.addIssue({ code: "custom", path: ["endTime"], message: "Jam selesai harus setelah jam mulai." });
      }
    }
    const loc = [v.latitude, v.longitude, v.radiusM];
    if (loc.some((x) => x !== undefined) && loc.some((x) => x === undefined)) {
      for (const [field, value] of [
        ["latitude", v.latitude],
        ["longitude", v.longitude],
        ["radiusM", v.radiusM],
      ] as const) {
        if (value === undefined)
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: "Isi latitude, longitude, dan radius sekaligus, atau kosongkan ketiganya.",
          });
      }
    }
  });

export type EventInput = z.infer<typeof eventSchema>;
