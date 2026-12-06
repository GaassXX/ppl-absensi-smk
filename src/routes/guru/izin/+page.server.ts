// MD-05: wali kelas mengonfirmasi izin/sakit siswa di kelasnya (MG-14), dari src/app/guru/izin/page.tsx dan
// actions.ts.
import { parseLeaveTab } from "#lib/attendance/labels.js";
import { requireRole } from "#lib/server/auth.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import { reviewLeave } from "#lib/server/leave-review.js";
import { getLeaveQueue } from "#lib/server/queries/leave.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const { homeroomClasses } = await requireTeacher(locals);
  const current = parseLeaveTab(url.searchParams.get("status"));
  if (homeroomClasses.length === 0) return { current, classNames: [], leaves: [], pendingCount: 0 };
  const { leaves, pendingCount } = await getLeaveQueue(
    homeroomClasses.map((c) => c.id),
    current,
  );
  return { current, classNames: homeroomClasses.map((c) => c.name), leaves, pendingCount };
};

export const actions: Actions = {
  review: async ({ locals, request }) => reviewLeave(requireRole(locals, "TEACHER"), await request.formData()),
};
