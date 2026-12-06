// I4-07: ubah, hapus, dan aktif/nonaktifkan jadwal (MG-11), dari src/app/admin/jadwal/[id]/page.tsx dan
// `updateSchedule`, `deleteSchedule`, `setScheduleActive` di src/app/admin/jadwal/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { semesterLabel } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { attendanceSessions, schedules } from "#lib/server/schema.js";
import { getLessonSettings } from "#lib/server/settings.js";
import { DAY_LABELS, dateToTime, timeToDate } from "#lib/schedule-time.js";
import { scheduleSchema } from "#lib/validation/master-data.js";
import {
  SCHEDULE_WITH,
  checkReferences,
  clashMessage,
  describeSchedule,
  getScheduleFormData,
  readScheduleForm,
} from "../schedule.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findSchedule = (id: number) =>
  db.query.schedules.findFirst({
    where: { id },
    with: SCHEDULE_WITH,
    extras: { sessionCount: (t) => db.$count(attendanceSessions, eq(attendanceSessions.scheduleId, t.id)) },
  });

const backTo = (semesterId: number, className: string) =>
  `/admin/jadwal?semester=${semesterId}&kelas=${encodeURIComponent(className)}`;

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const schedule = found(
    await db.query.schedules.findFirst({
      where: { id },
      with: {
        class: { columns: { name: true } },
        subject: { columns: { name: true } },
        semester: { with: { academicYear: { columns: { name: true } } } },
      },
      extras: { sessionCount: (t) => db.$count(attendanceSessions, eq(attendanceSessions.scheduleId, t.id)) },
    }),
  );
  const [data, lesson] = await Promise.all([
    getScheduleFormData({ subjectId: schedule.subjectId, teacherId: schedule.teacherId }),
    getLessonSettings(),
  ]);
  return {
    ...data,
    lessonMinutes: lesson.lessonMinutes,
    schedule: {
      id,
      subjectName: schedule.subject.name,
      className: schedule.class.name,
      semesterId: schedule.semesterId,
      semesterLabel: semesterLabel(schedule.semester),
      when: `${DAY_LABELS[schedule.day]} ${dateToTime(schedule.startTime)}-${dateToTime(schedule.endTime)}`,
      isActive: schedule.isActive,
      used: schedule.sessionCount,
    },
    initial: {
      semesterId: schedule.semesterId,
      classId: schedule.classId,
      subjectId: schedule.subjectId,
      teacherId: schedule.teacherId,
      day: schedule.day,
      startTime: dateToTime(schedule.startTime),
      endTime: dateToTime(schedule.endTime),
    },
  };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const scheduleId = requireId(params.id);
    const existing = await findSchedule(scheduleId);
    if (!existing) return fail(404, { message: "Jadwal tidak ditemukan." } satisfies FormState);

    const formData = await request.formData();
    const parsed = scheduleSchema.safeParse(readScheduleForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    // Jadwal yang sudah dipakai sesi: semester, kelas, dan mapel dikunci agar riwayat sesi tetap benar.
    if (
      existing.sessionCount > 0 &&
      (data.semesterId !== existing.semesterId || data.classId !== existing.classId || data.subjectId !== existing.subjectId)
    ) {
      return fail(400, {
        message:
          "Semester, kelas, dan mapel jadwal ini terkunci karena sudah dipakai sesi absensi. Nonaktifkan jadwal ini lalu buat jadwal baru.",
      } satisfies FormState);
    }
    const refs = await checkReferences(data, formData, { subjectId: existing.subjectId, teacherId: existing.teacherId });
    if ("error" in refs) return fail(400, refs.error);
    if (existing.isActive) {
      const clash = await clashMessage(data, scheduleId);
      if (clash) return fail(400, fieldError("startTime", clash, formData));
    }

    await db
      .update(schedules)
      .set({
        semesterId: data.semesterId,
        classId: data.classId,
        subjectId: data.subjectId,
        teacherId: data.teacherId,
        day: data.day,
        startTime: timeToDate(data.startTime),
        endTime: timeToDate(data.endTime),
      })
      .where(eq(schedules.id, scheduleId));
    const text = describeSchedule(refs.subject.name, refs.cls.name, data.day, data.startTime, data.endTime);
    await logAudit({
      userId: admin.id,
      action: "SCHEDULE_UPDATE",
      entity: "schedules",
      entityId: scheduleId,
      detail: {
        before: describeSchedule(
          existing.subject.name,
          existing.class.name,
          existing.day,
          dateToTime(existing.startTime),
          dateToTime(existing.endTime),
        ),
        beforeTeacher: existing.teacher.name,
        after: text,
        afterTeacher: refs.teacher.name,
      },
    });

    setFlash(`Jadwal ${text} (${refs.teacher.name}) disimpan.`);
    redirect(303, backTo(data.semesterId, refs.cls.name));
  },

  /** Jadwal yang belum pernah dipakai sesi boleh dihapus; yang sudah dipakai hanya bisa dinonaktifkan. */
  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const scheduleId = requireId(params.id);
    const existing = await findSchedule(scheduleId);
    if (!existing) return fail(404, { message: "Jadwal tidak ditemukan." } satisfies FormState);
    if (existing.sessionCount > 0) {
      return fail(400, {
        message: `Jadwal ini sudah dipakai di ${existing.sessionCount} sesi absensi, jadi hanya bisa dinonaktifkan.`,
      } satisfies FormState);
    }

    const text = describeSchedule(
      existing.subject.name,
      existing.class.name,
      existing.day,
      dateToTime(existing.startTime),
      dateToTime(existing.endTime),
    );
    await db.delete(schedules).where(eq(schedules.id, scheduleId));
    await logAudit({
      userId: admin.id,
      action: "SCHEDULE_DELETE",
      entity: "schedules",
      entityId: scheduleId,
      detail: { text, teacher: existing.teacher.name },
    });

    setFlash(`Jadwal ${text} dihapus.`);
    redirect(303, backTo(existing.semesterId, existing.class.name));
  },

  /** Menonaktifkan atau mengaktifkan lagi jadwal (isian `active`). Jadwal nonaktif tidak muncul di beranda guru dan siswa. */
  setActive: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const scheduleId = requireId(params.id);
    const active = (await request.formData()).get("active") === "true";
    const existing = await findSchedule(scheduleId);
    if (!existing) return fail(404, { message: "Jadwal tidak ditemukan." } satisfies FormState);
    const start = dateToTime(existing.startTime);
    const end = dateToTime(existing.endTime);
    if (active) {
      const clash = await clashMessage({ ...existing, startTime: start, endTime: end }, scheduleId);
      if (clash) return fail(400, { message: `Tidak bisa diaktifkan: ${clash}` } satisfies FormState);
    }

    await db.update(schedules).set({ isActive: active }).where(eq(schedules.id, scheduleId));
    const text = describeSchedule(existing.subject.name, existing.class.name, existing.day, start, end);
    await logAudit({
      userId: admin.id,
      action: active ? "SCHEDULE_ACTIVATE" : "SCHEDULE_DEACTIVATE",
      entity: "schedules",
      entityId: scheduleId,
      detail: { text },
    });
    // Tombolnya berganti setelah berhasil, jadi pesan disampaikan lewat flash di daftar jadwal.
    setFlash(
      active
        ? `Jadwal ${text} aktif lagi.`
        : `Jadwal ${text} dinonaktifkan. Jadwal ini tidak muncul lagi di beranda guru dan siswa; riwayat sesinya tetap tersimpan.`,
    );
    redirect(303, backTo(existing.semesterId, existing.class.name));
  },
};
