// Admin TU melihat daftar hadir sesi mana pun (tanpa QR Code) dan bisa mengisi absen manual sebagai cadangan
// (MG-13), dari src/app/admin/sesi/[id]/page.tsx.
import { SESSION_SOURCE_WITH } from "#lib/attendance/source.js";
import { cancelManualAttendance, recordManualAttendance } from "#lib/server/attendance/manual.js";
import { getSessionPageData } from "#lib/server/attendance/session-page.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { found, requireId } from "#lib/server/params.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const session = found(
    await db.query.attendanceSessions.findFirst({
      where: { id },
      with: { ...SESSION_SOURCE_WITH, teacher: { columns: { name: true } } },
    }),
  );
  return { ...(await getSessionPageData(session)), teacherName: session.teacher.name };
};

export const actions: Actions = {
  manual: async ({ locals, params, request }) =>
    recordManualAttendance(requireRole(locals, "ADMIN"), requireId(params.id), await request.formData()),

  cancelManual: async ({ locals, request }) => cancelManualAttendance(requireRole(locals, "ADMIN"), await request.formData()),
};
