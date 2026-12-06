// Pengaturan yang diubah Admin TU dari aplikasi, disimpan di tabel app_settings (MG-10), dari src/lib/settings.ts.
import {
  attentionSchema,
  DEFAULT_ATTENTION,
  DEFAULT_LESSON,
  lessonSchema,
  type AttentionSettings,
  type LessonSettings,
} from "#lib/validation/settings.js";
import { db } from "./db.js";
import { appSettings } from "./schema.js";

const ATTENTION_KEY = "attention";
const LESSON_KEY = "lesson";

async function readSetting(key: string) {
  const row = await db.query.appSettings.findFirst({ where: { key }, columns: { value: true } });
  return row?.value ?? {};
}

/** Pengganti `upsert` Prisma: `insert ... on conflict do update`. */
async function saveSetting(key: string, value: AttentionSettings | LessonSettings) {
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
