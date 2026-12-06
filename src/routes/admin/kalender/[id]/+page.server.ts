// MD-07/MD-09: ubah dan hapus libur/kegiatan, serta daftar sesi kegiatan (MG-11), dari
// src/app/admin/kalender/[id]/page.tsx, `updateEvent`, dan `deleteEvent`.
import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { isSessionOpen } from "#lib/attendance/rules.js";
import { config } from "#lib/server/config.js";
import { fieldError, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { schoolNow } from "#lib/server/school-time.js";
import { attendance, attendanceSessions, schoolEventClasses, schoolEvents } from "#lib/server/schema.js";
import { dateToTime } from "#lib/schedule-time.js";
import { formatDate, formatTime } from "#lib/time.js";
import { eventAuditDetail, eventFlashText, getEventFormData, validateEvent } from "../event.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findEvent = (id: number) =>
  db.query.schoolEvents.findFirst({
    where: { id },
    extras: { sessionCount: (t) => db.$count(attendanceSessions, eq(attendanceSessions.eventId, t.id)) },
  });

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const event = found(
    await db.query.schoolEvents.findFirst({
      where: { id },
      with: {
        classes: { columns: { classId: true } },
        sessions: {
          orderBy: { openedAt: "desc" },
          columns: { id: true, openedAt: true, status: true, expiresAt: true },
          with: { teacher: { columns: { name: true } } },
          extras: { attendanceCount: (t) => db.$count(attendance, eq(attendance.sessionId, t.id)) },
        },
      },
    }),
  );
  const { years, teacherOptions } = await getEventFormData(event.teacherId);
  const tz = config.timezone;
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  return {
    id,
    name: event.name,
    type: event.type,
    // Waktu sesi sudah diformat di server: tampilannya tidak bergantung zona waktu browser.
    sessions: event.sessions.map((s) => ({
      id: s.id,
      date: formatDate(s.openedAt, tz),
      time: formatTime(s.openedAt, tz),
      open: isSessionOpen(s),
      teacherName: s.teacher.name,
      attendanceCount: s.attendanceCount,
    })),
    years,
    teacherOptions,
    today: schoolNow().date,
    event: {
      name: event.name,
      type: event.type,
      dateFrom: iso(event.dateFrom),
      dateTo: iso(event.dateTo),
      classIds: event.classes.map((c) => c.classId),
      teacherId: event.teacherId,
      startTime: event.startTime ? dateToTime(event.startTime) : null,
      endTime: event.endTime ? dateToTime(event.endTime) : null,
      latitude: event.latitude?.toString() ?? null,
      longitude: event.longitude?.toString() ?? null,
      radiusM: event.radiusM,
    },
  };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const eventId = requireId(params.id);
    const existing = await findEvent(eventId);
    if (!existing) return fail(404, { message: "Data kalender tidak ditemukan." } satisfies FormState);

    const formData = await request.formData();
    const result = await validateEvent(formData);
    if (!result.ok) return fail(400, result.error);
    if (existing.sessionCount > 0 && result.data.teacherId === null) {
      return fail(
        400,
        fieldError("teacherId", "Kegiatan ini sudah punya sesi absensi, penanggung jawab tidak bisa dikosongkan.", formData),
      );
    }

    // Pengganti `classes: { deleteMany: {}, create: [...] }` bersarang di Prisma.
    await db.transaction(async (tx) => {
      await tx.update(schoolEvents).set(result.data).where(eq(schoolEvents.id, eventId));
      await tx.delete(schoolEventClasses).where(eq(schoolEventClasses.eventId, eventId));
      if (result.classes.length) {
        await tx.insert(schoolEventClasses).values(result.classes.map((c) => ({ eventId, classId: c.id })));
      }
    });
    await logAudit({
      userId: admin.id,
      action: "EVENT_UPDATE",
      entity: "school_events",
      entityId: eventId,
      detail: eventAuditDetail(result.data, result.classes),
    });

    setFlash(eventFlashText("disimpan", result.data, result.classes));
    redirect(303, "/admin/kalender");
  },

  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const eventId = requireId(params.id);
    const existing = await findEvent(eventId);
    if (!existing) return fail(404, { message: "Data kalender tidak ditemukan." } satisfies FormState);
    if (existing.sessionCount > 0) {
      return fail(400, {
        message: "Kegiatan yang sudah punya sesi absensi tidak bisa dihapus agar riwayat kehadiran tetap utuh.",
      } satisfies FormState);
    }

    // Kelas terdampaknya ikut terhapus oleh foreign key `on delete cascade`.
    await db.delete(schoolEvents).where(eq(schoolEvents.id, eventId));
    await logAudit({
      userId: admin.id,
      action: "EVENT_DELETE",
      entity: "school_events",
      entityId: eventId,
      detail: { name: existing.name, type: existing.type, dateFrom: existing.dateFrom.toISOString().slice(0, 10) },
    });

    setFlash(`"${existing.name}" dihapus dari kalender.`);
    redirect(303, "/admin/kalender");
  },
};
