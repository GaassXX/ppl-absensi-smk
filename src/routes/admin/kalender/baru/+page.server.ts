// MD-07: tambah libur/kegiatan (MG-11), dari src/app/admin/kalender/baru/page.tsx dan `createEvent`.
import { fail, redirect } from "@sveltejs/kit";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { schoolNow } from "#lib/server/school-time.js";
import { schoolEventClasses, schoolEvents } from "#lib/server/schema.js";
import { eventAuditDetail, eventFlashText, getEventFormData, validateEvent } from "../event.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  return { ...(await getEventFormData()), today: schoolNow().date };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const result = await validateEvent(await request.formData());
    if (!result.ok) return fail(400, result.error);

    // Pengganti `classes: { create: [...] }` bersarang di Prisma.
    const event = await db.transaction(async (tx) => {
      const [event] = await tx.insert(schoolEvents).values(result.data).returning({ id: schoolEvents.id });
      if (result.classes.length) {
        await tx.insert(schoolEventClasses).values(result.classes.map((c) => ({ eventId: event.id, classId: c.id })));
      }
      return event;
    });
    await logAudit({
      userId: admin.id,
      action: "EVENT_CREATE",
      entity: "school_events",
      entityId: event.id,
      detail: eventAuditDetail(result.data, result.classes),
    });

    setFlash(eventFlashText("ditambahkan", result.data, result.classes));
    redirect(303, "/admin/kalender");
  },
};
