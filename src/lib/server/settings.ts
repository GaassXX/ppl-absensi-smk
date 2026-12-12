// Pengaturan yang diubah Admin TU dari aplikasi, disimpan di tabel app_settings (MG-10), dari src/lib/settings.ts.
import { z } from "zod";
import {
  attachmentSettingsSchema,
  attentionSchema,
  checkoutSchema,
  dailySchema,
  DEFAULT_ATTACHMENT_SETTINGS,
  DEFAULT_ATTENTION,
  DEFAULT_CHECKOUT,
  DEFAULT_DAILY,
  DEFAULT_LESSON,
  lessonSchema,
  type AttachmentSettings,
  type AttentionSettings,
  type CheckoutSettings,
  type DailySettings,
  type LessonSettings,
} from "#lib/validation/settings.js";
import type { JsonValue } from "./schema.js";
import { db } from "./db.js";
import { appSettings } from "./schema.js";

const ATTENTION_KEY = "attention";
const LESSON_KEY = "lesson";
const ATTACHMENT_KEY = "attachment";
const CHECKOUT_KEY = "checkout";
const DAILY_KEY = "daily";
const ATTACHMENT_CLEANUP_KEY = "attachment_cleanup";

async function readSetting(key: string) {
  const row = await db.query.appSettings.findFirst({ where: { key }, columns: { value: true } });
  return row?.value ?? {};
}

/** Pengganti `upsert` Prisma: `insert ... on conflict do update`. */
async function saveSetting(key: string, value: { [key: string]: JsonValue }) {
  await db
    .insert(appSettings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
}

/** Batas "siswa perlu perhatian". Nilai yang rusak atau belum diatur memakai default. */
export async function getAttentionSettings(): Promise<AttentionSettings> {
  const parsed = attentionSchema.safeParse(await readSetting(ATTENTION_KEY));
  return parsed.success ? parsed.data : DEFAULT_ATTENTION;
}

export const saveAttentionSettings = (value: AttentionSettings) => saveSetting(ATTENTION_KEY, value);

/** Lama satu jam pelajaran (PU-13). Nilai yang rusak atau belum diatur memakai default. */
export async function getLessonSettings(): Promise<LessonSettings> {
  const parsed = lessonSchema.safeParse(await readSetting(LESSON_KEY));
  return parsed.success ? parsed.data : DEFAULT_LESSON;
}

export const saveLessonSettings = (value: LessonSettings) => saveSetting(LESSON_KEY, value);

/** I4-16: batas hari sakit yang wajib surat dokter, dan masa simpan lampiran. */
export async function getAttachmentSettings(): Promise<AttachmentSettings> {
  const parsed = attachmentSettingsSchema.safeParse(await readSetting(ATTACHMENT_KEY));
  return parsed.success ? parsed.data : DEFAULT_ATTACHMENT_SETTINGS;
}

export const saveAttachmentSettings = (value: AttachmentSettings) => saveSetting(ATTACHMENT_KEY, value);

/** Jendela absen selesai per pelajaran. Nilai yang rusak atau belum diatur memakai default. */
export async function getCheckoutSettings(): Promise<CheckoutSettings> {
  const parsed = checkoutSchema.safeParse(await readSetting(CHECKOUT_KEY));
  return parsed.success ? parsed.data : DEFAULT_CHECKOUT;
}

export const saveCheckoutSettings = (value: CheckoutSettings) => saveSetting(CHECKOUT_KEY, value);

/** D-28: jam masuk, jam pulang, dan pembukaan absen pulang untuk absen harian. */
export async function getDailySettings(): Promise<DailySettings> {
  const parsed = dailySchema.safeParse(await readSetting(DAILY_KEY));
  return parsed.success ? parsed.data : DEFAULT_DAILY;
}

export const saveDailySettings = (value: DailySettings) => saveSetting(DAILY_KEY, value);

/** Aturan waktu sesi untuk `lessonTimes`: absen selesai per pelajaran dan absen pulang harian (D-26, D-28). */
export type SessionRules = CheckoutSettings & { dailyCheckoutMinutes: number };

export async function getSessionRules(): Promise<SessionRules> {
  const [checkout, daily] = await Promise.all([getCheckoutSettings(), getDailySettings()]);
  return { ...checkout, dailyCheckoutMinutes: daily.checkoutMinutes };
}

const cleanupStatusSchema = z.object({ at: z.string(), expired: z.number(), orphans: z.number() });

/** Hasil pembersihan lampiran terakhir, untuk ditampilkan di Pengaturan. `null` jika belum pernah berjalan. */
export type AttachmentCleanupStatus = z.infer<typeof cleanupStatusSchema>;

export async function getAttachmentCleanupStatus(): Promise<AttachmentCleanupStatus | null> {
  const parsed = cleanupStatusSchema.safeParse(await readSetting(ATTACHMENT_CLEANUP_KEY));
  return parsed.success ? parsed.data : null;
}

export const saveAttachmentCleanupStatus = (value: AttachmentCleanupStatus) => saveSetting(ATTACHMENT_CLEANUP_KEY, value);
