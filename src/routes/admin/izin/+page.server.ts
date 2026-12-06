// FR-11: Admin TU menyetujui atau menolak pengajuan izin/sakit sebagai cadangan wali kelas (MD-05, MG-14),
// dari src/app/admin/izin/page.tsx dan actions.ts.
import { parseLeaveTab } from "#lib/attendance/labels.js";
import { requireRole } from "#lib/server/auth.js";
import { reviewLeave } from "#lib/server/leave-review.js";
import { getLeaveQueue } from "#lib/server/queries/leave.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const current = parseLeaveTab(url.searchParams.get("status"));
  const { leaves, pendingCount } = await getLeaveQueue(null, current);
  return { current, leaves, pendingCount };
};

export const actions: Actions = {
  review: async ({ locals, request }) => reviewLeave(requireRole(locals, "ADMIN"), await request.formData()),
};
