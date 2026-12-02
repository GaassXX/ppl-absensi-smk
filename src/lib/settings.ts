// Pengaturan yang diubah Admin TU dari aplikasi, disimpan di tabel app_settings.
import "server-only";
import { prisma } from "@/lib/prisma";
import {
  attentionSchema,
  DEFAULT_ATTENTION,
  DEFAULT_LESSON,
  lessonSchema,
  type AttentionSettings,
  type LessonSettings,
} from "@/lib/validation/settings";

const ATTENTION_KEY = "attention";
const LESSON_KEY = "lesson";

/** Batas "siswa perlu perhatian". Nilai yang rusak atau belum diatur memakai default. */
export async function getAttentionSettings(): Promise<AttentionSettings> {
  const row = await prisma.appSetting.findUnique({ where: { key: ATTENTION_KEY } });
  const parsed = attentionSchema.safeParse(row?.value ?? {});
  return parsed.success ? parsed.data : DEFAULT_ATTENTION;
}

export async function saveAttentionSettings(value: AttentionSettings) {
  await prisma.appSetting.upsert({
    where: { key: ATTENTION_KEY },
    update: { value },
    create: { key: ATTENTION_KEY, value },
  });
}

/** Lama satu jam pelajaran (PU-13). Nilai yang rusak atau belum diatur memakai default. */
export async function getLessonSettings(): Promise<LessonSettings> {
  const row = await prisma.appSetting.findUnique({ where: { key: LESSON_KEY } });
  const parsed = lessonSchema.safeParse(row?.value ?? {});
  return parsed.success ? parsed.data : DEFAULT_LESSON;
}

export async function saveLessonSettings(value: LessonSettings) {
  await prisma.appSetting.upsert({
    where: { key: LESSON_KEY },
    update: { value },
    create: { key: LESSON_KEY, value },
  });
}
