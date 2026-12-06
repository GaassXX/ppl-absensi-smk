// I4-07: tambah jadwal (MG-11), dari src/app/admin/jadwal/baru/page.tsx dan `createSchedule`.
import { fail, redirect } from "@sveltejs/kit";
import { semesterLabel } from "#lib/academic.js";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { schedules } from "#lib/server/schema.js";
import { getLessonSettings } from "#lib/server/settings.js";
import { timeToDate } from "#lib/schedule-time.js";
import { scheduleSchema } from "#lib/validation/master-data.js";
import { checkReferences, clashMessage, describeSchedule, getScheduleFormData, readScheduleForm } from "../schedule.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const sp = url.searchParams;
  const [data, lesson] = await Promise.all([getScheduleFormData(), getLessonSettings()]);
  // Nilai awal dari daftar yang sedang dibuka: semesternya, dan kelasnya jika difilter.
  const semester =
    data.semesters.find((s) => String(s.value) === sp.get("semester")) ??
    data.semesters.find((s) => s.value === data.currentSemesterId);
  const classId = semester
    ? data.classesByYear[semester.yearId]?.flatMap((g) => g.options).find((c) => String(c.value) === sp.get("kelas"))?.value
    : undefined;
  return { ...data, semesterId: semester?.value ?? null, classId, lessonMinutes: lesson.lessonMinutes };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = scheduleSchema.safeParse(readScheduleForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const refs = await checkReferences(data, formData);
    if ("error" in refs) return fail(400, refs.error);
    const clash = await clashMessage(data);
    if (clash) return fail(400, fieldError("startTime", clash, formData));

    const [schedule] = await db
      .insert(schedules)
      .values({
        semesterId: data.semesterId,
        classId: data.classId,
        subjectId: data.subjectId,
        teacherId: data.teacherId,
        day: data.day,
        startTime: timeToDate(data.startTime),
        endTime: timeToDate(data.endTime),
      })
      .returning({ id: schedules.id });
    const text = describeSchedule(refs.subject.name, refs.cls.name, data.day, data.startTime, data.endTime);
    await logAudit({
      userId: admin.id,
      action: "SCHEDULE_CREATE",
      entity: "schedules",
      entityId: schedule.id,
      detail: { ...data, text },
    });

    setFlash(`Jadwal ${text} (${refs.teacher.name}) disimpan untuk ${semesterLabel(refs.semester)}.`);
    // Kembali ke jadwal kelas itu agar jadwal berikutnya untuk kelas yang sama cepat ditambahkan.
    redirect(303, `/admin/jadwal?semester=${data.semesterId}&kelas=${encodeURIComponent(refs.cls.name)}`);
  },
};
