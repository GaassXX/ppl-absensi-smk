// Pengaturan yang diubah Admin TU dari aplikasi, disimpan di tabel app_settings.
import "server-only";
import { prisma } from "@/lib/prisma";
import { attentionSchema, DEFAULT_ATTENTION, type AttentionSettings } from "@/lib/validation/settings";

const ATTENTION_KEY = "attention";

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
