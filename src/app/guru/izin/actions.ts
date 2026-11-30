"use server";

import { requireRole } from "@/lib/dal";
import type { FormState } from "@/lib/forms";
import { reviewLeaveAs } from "@/lib/leave-review";

/** MD-05: wali kelas menyetujui atau menolak izin/sakit siswa di kelasnya. */
export async function reviewLeaveAsHomeroom(leaveId: number, decision: "APPROVED" | "REJECTED"): Promise<FormState> {
  const user = await requireRole("TEACHER");
  return reviewLeaveAs(user, leaveId, decision);
}
