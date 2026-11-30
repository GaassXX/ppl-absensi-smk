// Konfirmasi izin/sakit (FR-11, MD-05). Wali kelas mengonfirmasi pengajuan siswa di kelasnya;
// Admin TU tetap bisa sebagai cadangan jika wali kelas berhalangan. Guru mata pelajaran lain
// tidak bisa, karena izin berlaku per tanggal (bukan per pelajaran) dan dua guru bisa memutuskan berbeda.
import "server-only";
import { revalidatePath } from "next/cache";
import type { CurrentUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { isHomeroomOf } from "@/lib/homeroom";

export async function reviewLeaveAs(user: CurrentUser, leaveId: number, decision: "APPROVED" | "REJECTED"): Promise<FormState> {
  const leave = await prisma.leaveRequest.findUnique({
    where: { id: leaveId },
    select: { id: true, type: true, student: { select: { className: true } } },
  });
  // Dispensasi dibuat langsung disetujui oleh guru/Admin TU, tidak lewat antrean konfirmasi.
  if (!leave || leave.type === "DISPENSASI") return { message: "Pengajuan tidak ditemukan." };

  let reviewerRole: "ADMIN" | "WALI_KELAS";
  if (user.role === "ADMIN") {
    reviewerRole = "ADMIN";
  } else if (user.role === "TEACHER" && (await isHomeroomOf(user.id, leave.student.className))) {
    reviewerRole = "WALI_KELAS";
  } else {
    await logAudit({ userId: user.id, action: "LEAVE_REVIEW_REJECTED", entity: "leave_requests", entityId: leaveId, detail: { reason: "NOT_HOMEROOM" } });
    return { message: "Hanya wali kelas siswa ini atau Admin TU yang bisa mengonfirmasi." };
  }

  // Hanya pengajuan yang masih menunggu yang bisa diproses (mencegah dua orang memproses bersamaan).
  const result = await prisma.leaveRequest.updateMany({
    where: { id: leaveId, status: "PENDING" },
    data: { status: decision, reviewedBy: user.id, reviewedAt: new Date() },
  });
  if (result.count === 0) return { message: "Pengajuan sudah diproses atau dibatalkan." };

  await logAudit({
    userId: user.id,
    action: decision === "APPROVED" ? "LEAVE_APPROVE" : "LEAVE_REJECT",
    entity: "leave_requests",
    entityId: leaveId,
    detail: { reviewerRole, className: leave.student.className },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
  return { success: true, message: decision === "APPROVED" ? "Pengajuan disetujui." : "Pengajuan ditolak." };
}
