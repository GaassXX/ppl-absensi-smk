// MD-08 dan PU-13: pengaturan laporan dan jam pelajaran (MG-10), dari src/app/admin/pengaturan/.
import { fail } from "@sveltejs/kit";
import { invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { getAttentionSettings, getLessonSettings, saveAttentionSettings, saveLessonSettings } from "#lib/server/settings.js";
import { attentionSchema, lessonSchema } from "#lib/validation/settings.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const [attention, lesson] = await Promise.all([getAttentionSettings(), getLessonSettings()]);
  return { attention, lesson };
};

export const actions: Actions = {
  /** MD-08: Admin TU mengatur batas "siswa perlu perhatian" untuk Guru BK dan wali kelas. */
  attention: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = attentionSchema.safeParse({
      alpaMin: formData.get("alpaMin"),
      lateMin: formData.get("lateMin"),
      periodDays: formData.get("periodDays"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));

    const before = await getAttentionSettings();
    await saveAttentionSettings(parsed.data);
    await logAudit({
      userId: admin.id,
      action: "SETTINGS_UPDATE",
      entity: "app_settings",
      detail: { key: "attention", before, after: parsed.data },
    });
    return { success: true, message: "Pengaturan disimpan." } satisfies FormState;
  },

  /** PU-13: lama satu jam pelajaran untuk tombol durasi di form jadwal. */
  lesson: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = lessonSchema.safeParse({ lessonMinutes: formData.get("lessonMinutes") });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));

    const before = await getLessonSettings();
    await saveLessonSettings(parsed.data);
    await logAudit({
      userId: admin.id,
      action: "SETTINGS_UPDATE",
      entity: "app_settings",
      detail: { key: "lesson", before, after: parsed.data },
    });
    return { success: true, message: "Lama jam pelajaran disimpan." } satisfies FormState;
  },
};
