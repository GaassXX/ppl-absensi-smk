// MD-08 dan PU-13: pengaturan laporan dan jam pelajaran (MG-10), dari src/app/admin/pengaturan/.
// I4-16: aturan lampiran surat izin (wajib surat dokter dan masa simpan) beserta pembersihannya.
// 13 Desember 2026: jendela absen selesai per pelajaran, sebelumnya di file environment, dan jam absen harian (D-28).
import { fail } from "@sveltejs/kit";
import { invalidForm, type FormState } from "#lib/forms.js";
import { cleanupAttachments, getAttachmentStats } from "#lib/server/attachments.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { config } from "#lib/server/config.js";
import {
  getAttachmentCleanupStatus,
  getAttachmentSettings,
  getAttentionSettings,
  getCheckoutSettings,
  getDailySettings,
  getLessonSettings,
  saveAttachmentSettings,
  saveAttentionSettings,
  saveCheckoutSettings,
  saveDailySettings,
  saveLessonSettings,
} from "#lib/server/settings.js";
import { addMinutes } from "#lib/schedule-time.js";
import { formatDate, formatTime } from "#lib/time.js";
import {
  attachmentSettingsSchema,
  attentionSchema,
  checkoutSchema,
  dailySchema,
  lessonSchema,
} from "#lib/validation/settings.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const [attention, lesson, checkout, daily, attachment, stats, cleanup] = await Promise.all([
    getAttentionSettings(),
    getLessonSettings(),
    getCheckoutSettings(),
    getDailySettings(),
    getAttachmentSettings(),
    getAttachmentStats(),
    getAttachmentCleanupStatus(),
  ]);
  // Jam pembersihan disusun di server dengan zona waktu sekolah (config.ts tidak bisa dipakai di browser).
  const at = cleanup ? new Date(cleanup.at) : null;
  return {
    attention,
    lesson,
    checkout,
    daily,
    // Contoh jam absen harian, dihitung di server supaya sama dengan aturan yang dipakai saat absen.
    lateAfterMinutes: config.lateAfterMinutes,
    dailyOpensAt: addMinutes(daily.startTime, -config.openSessionEarlyMinutes),
    dailyLateAt: addMinutes(daily.startTime, config.lateAfterMinutes),
    dailyCheckoutAt: addMinutes(daily.endTime, -daily.checkoutMinutes),
    attachment,
    attachmentStats: stats,
    lastCleanup:
      cleanup && at ? { ...cleanup, text: `${formatDate(at, config.timezone)} pukul ${formatTime(at, config.timezone)}` } : null,
  };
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

  /** Jendela absen selesai: dibuka setelah sekian persen pelajaran, ditutup sekian menit setelah pelajaran selesai. */
  checkout: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = checkoutSchema.safeParse({
      afterPercent: formData.get("afterPercent"),
      graceMinutes: formData.get("graceMinutes"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));

    const before = await getCheckoutSettings();
    await saveCheckoutSettings(parsed.data);
    await logAudit({
      userId: admin.id,
      action: "SETTINGS_UPDATE",
      entity: "app_settings",
      detail: { key: "checkout", before, after: parsed.data },
    });
    return { success: true, message: "Aturan absen selesai disimpan." } satisfies FormState;
  },

  /** D-28: jam masuk, jam pulang, dan pembukaan absen pulang untuk absen harian wali kelas. */
  daily: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = dailySchema.safeParse({
      startTime: formData.get("startTime"),
      endTime: formData.get("endTime"),
      checkoutMinutes: formData.get("checkoutMinutes"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));

    const before = await getDailySettings();
    await saveDailySettings(parsed.data);
    await logAudit({
      userId: admin.id,
      action: "SETTINGS_UPDATE",
      entity: "app_settings",
      detail: { key: "daily", before, after: parsed.data },
    });
    return {
      success: true,
      message: "Jam absen harian disimpan. Absen harian yang sudah dibuka hari ini tetap memakai jam lama.",
    } satisfies FormState;
  },

  /** I4-16: batas hari sakit yang wajib surat dokter, dan masa simpan lampiran. */
  attachment: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = attachmentSettingsSchema.safeParse({
      sickNoteMinDays: formData.get("sickNoteMinDays"),
      keepSemesters: formData.get("keepSemesters"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));

    const before = await getAttachmentSettings();
    await saveAttachmentSettings(parsed.data);
    await logAudit({
      userId: admin.id,
      action: "SETTINGS_UPDATE",
      entity: "app_settings",
      detail: { key: "attachment", before, after: parsed.data },
    });
    return { success: true, message: "Aturan lampiran disimpan." } satisfies FormState;
  },

  /** I4-16: menjalankan pembersihan lampiran sekarang, tanpa menunggu jadwal harian. */
  cleanupAttachments: async ({ locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const result = await cleanupAttachments(admin.id);
    const parts = [`${result.expired} lampiran dihapus karena masa simpan berakhir`];
    if (result.orphans > 0) parts.push(`${result.orphans} file tanpa data pengajuan dihapus`);
    return { success: true, message: `Pembersihan selesai: ${parts.join(", ")}.` } satisfies FormState;
  },
};
