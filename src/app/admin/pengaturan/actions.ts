"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/dal";
import { logAudit } from "@/lib/audit";
import { invalidForm, type FormState } from "@/lib/forms";
import { getAttentionSettings, getLessonSettings, saveAttentionSettings, saveLessonSettings } from "@/lib/settings";
import { attentionSchema, lessonSchema } from "@/lib/validation/settings";

/** MD-08: Admin TU mengatur batas "siswa perlu perhatian" untuk Guru BK dan wali kelas. */
export async function updateAttentionSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const parsed = attentionSchema.safeParse({
    alpaMin: formData.get("alpaMin"),
    lateMin: formData.get("lateMin"),
    periodDays: formData.get("periodDays"),
  });
  if (!parsed.success) return invalidForm(parsed.error, formData);

  const before = await getAttentionSettings();
  await saveAttentionSettings(parsed.data);
  await logAudit({ userId: admin.id, action: "SETTINGS_UPDATE", entity: "app_settings", detail: { key: "attention", before, after: parsed.data } });

  revalidatePath("/admin/pengaturan");
  revalidatePath("/bk", "layout");
  revalidatePath("/guru", "layout");
  return { success: true, message: "Pengaturan disimpan." };
}

/** PU-13: lama satu jam pelajaran untuk tombol durasi di form jadwal. */
export async function updateLessonSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const parsed = lessonSchema.safeParse({ lessonMinutes: formData.get("lessonMinutes") });
  if (!parsed.success) return invalidForm(parsed.error, formData);

  const before = await getLessonSettings();
  await saveLessonSettings(parsed.data);
  await logAudit({ userId: admin.id, action: "SETTINGS_UPDATE", entity: "app_settings", detail: { key: "lesson", before, after: parsed.data } });

  revalidatePath("/admin/pengaturan");
  revalidatePath("/admin/jadwal", "layout");
  return { success: true, message: "Lama jam pelajaran disimpan." };
}
