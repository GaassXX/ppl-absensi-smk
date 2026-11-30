"use server";

import { requireRole } from "@/lib/dal";
import type { FormState } from "@/lib/forms";
import { reviewLeaveAs } from "@/lib/leave-review";

/** FR-11: Admin TU menyetujui atau menolak pengajuan izin/sakit (cadangan wali kelas, MD-05). */
export async function reviewLeave(leaveId: number, decision: "APPROVED" | "REJECTED"): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  return reviewLeaveAs(admin, leaveId, decision);
}
