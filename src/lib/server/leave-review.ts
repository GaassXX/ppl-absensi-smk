// Konfirmasi izin/sakit (FR-11, MD-05), dari src/lib/leave-review.ts (MG-14). Wali kelas mengonfirmasi pengajuan
// siswa di kelasnya; Admin TU tetap bisa sebagai cadangan jika wali kelas berhalangan. Guru mata pelajaran lain
// tidak bisa, karena izin berlaku per tanggal (bukan per pelajaran) dan dua guru bisa memutuskan berbeda.
//
// Dipakai action `review` di /admin/izin dan /guru/izin. Server Action lama menerima id pengajuan dan keputusannya
// lewat `.bind()`; di sini keduanya dari isian tersembunyi dan diperiksa di server. Pemanggil wajib sudah memanggil
// requireRole, lalu meneruskan penggunanya ke sini.
import { fail } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { LEAVE_TYPE_LABEL, formatLeaveRange } from "#lib/attendance/labels.js";
import type { FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { logAudit } from "./audit.js";
import type { CurrentUser } from "./auth.js";
import { db } from "./db.js";
import { setFlash } from "./flash.js";
import { isHomeroomOf } from "./homeroom.js";
import { getStudentClassOn } from "./queries/academic.js";
import { leaveRequests } from "./schema.js";

const DECISIONS = ["APPROVED", "REJECTED"] as const;

export async function reviewLeave(user: CurrentUser, formData: FormData) {
  const leaveId = parseId(String(formData.get("leaveId") ?? ""));
  const decision = DECISIONS.find((d) => d === formData.get("decision"));
  if (!leaveId || !decision) return fail(400, { message: "Pengajuan tidak ditemukan." } satisfies FormState);

  const leave = await db.query.leaveRequests.findFirst({
    where: { id: leaveId },
    columns: { id: true, type: true, studentId: true, dateFrom: true, dateTo: true },
    with: { student: { columns: { name: true } } },
  });
  // Dispensasi dan PKL dibuat langsung disetujui oleh guru/Admin TU, tidak lewat antrean konfirmasi.
  if (!leave || (leave.type !== "IZIN" && leave.type !== "SAKIT"))
    return fail(400, { message: "Pengajuan tidak ditemukan." } satisfies FormState);
  // Wali kelas yang berwenang adalah wali kelas dari kelas siswa hari ini (iterasi 4).
  const studentClass = await getStudentClassOn(leave.studentId);

  let reviewerRole: "ADMIN" | "WALI_KELAS";
  if (user.role === "ADMIN") {
    reviewerRole = "ADMIN";
  } else if (user.role === "TEACHER" && studentClass && (await isHomeroomOf(user.id, studentClass.id))) {
    reviewerRole = "WALI_KELAS";
  } else {
    await logAudit({
      userId: user.id,
      action: "LEAVE_REVIEW_REJECTED",
      entity: "leave_requests",
      entityId: leaveId,
      detail: { reason: "NOT_HOMEROOM" },
    });
    return fail(400, { message: "Hanya wali kelas siswa ini atau Admin TU yang bisa mengonfirmasi." } satisfies FormState);
  }

  // Hanya pengajuan yang masih menunggu yang bisa diproses (mencegah dua orang memproses bersamaan).
  // `updateMany` Prisma mengembalikan jumlah baris; di sini baris yang berubah dibaca lewat `returning`.
  const updated = await db
    .update(leaveRequests)
    .set({ status: decision, reviewedBy: user.id, reviewedAt: new Date() })
    .where(and(eq(leaveRequests.id, leaveId), eq(leaveRequests.status, "PENDING")))
    .returning({ id: leaveRequests.id });
  if (updated.length === 0) return fail(400, { message: "Pengajuan sudah diproses atau dibatalkan." } satisfies FormState);

  await logAudit({
    userId: user.id,
    action: decision === "APPROVED" ? "LEAVE_APPROVE" : "LEAVE_REJECT",
    entity: "leave_requests",
    entityId: leaveId,
    detail: { reviewerRole, className: studentClass?.name ?? null },
  });
  // Barisnya langsung hilang dari tab "Menunggu" beserta tombolnya, jadi pesan di bawah tombol tidak sempat terbaca.
  // Pesannya juga ditampilkan di atas halaman, lengkap dengan nama siswa, supaya guru yakin tombolnya berhasil.
  const message = `${LEAVE_TYPE_LABEL[leave.type]} ${leave.student.name} (${formatLeaveRange(leave.dateFrom, leave.dateTo)}) ${
    decision === "APPROVED" ? "disetujui" : "ditolak"
  }.`;
  setFlash(message);
  return { success: true, message } satisfies FormState;
}
