// FR-11: pengajuan izin/sakit oleh siswa (MG-14), dari src/app/siswa/izin/page.tsx dan actions.ts.
// Pengajuan dikonfirmasi wali kelas dari kelas siswa hari ini; jika kelas belum punya wali kelas, Admin TU (MD-05).
// I4-16: lampiran surat (opsional, wajib untuk sakit panjang) bisa dikirim bersama pengajuan, atau disusulkan dan
// diganti selama pengajuan belum dikonfirmasi.
import { fail } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import { dbDate } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import {
  attachmentFileOf,
  attachmentValues,
  readUpload,
  removeFile,
  saveAttachment,
  sickDaysWithPrevious,
  writeUpload,
} from "#lib/server/attachments.js";
import { logAudit } from "#lib/server/audit.js";
import { isExclusionViolation } from "#lib/server/db-errors.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getHomeroomTeacher } from "#lib/server/homeroom.js";
import { lockStudentLeaves } from "#lib/server/leave-lock.js";
import { found } from "#lib/server/params.js";
import { getStudentClassOn } from "#lib/server/queries/academic.js";
import { leaveAttachments, leaveRequests } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { getAttachmentSettings } from "#lib/server/settings.js";
import { LEAVE_MAX_BACKDATE_DAYS, LEAVE_MAX_DAYS, leaveSchema } from "#lib/validation/leave.js";
import type { Actions, PageServerLoad } from "./$types";

const DAY_MS = 24 * 60 * 60 * 1000;
const OVERLAP_MESSAGE = "Sudah ada pengajuan lain yang menunggu atau disetujui pada tanggal tersebut.";

async function requireStudent(locals: App.Locals) {
  const user = requireRole(locals, "STUDENT");
  const student = found(await db.query.students.findFirst({ where: { userId: user.id }, columns: { id: true } }));
  return { user, studentId: student.id };
}

/** Wali kelas siswa hari ini, atau `null` jika kelasnya belum punya wali kelas. */
async function homeroomOf(studentId: number, date?: string) {
  const studentClass = await getStudentClassOn(studentId, date);
  return studentClass ? getHomeroomTeacher(studentClass.id) : null;
}

export const load: PageServerLoad = async ({ locals }) => {
  const { studentId } = await requireStudent(locals);
  const today = schoolNow().date;
  const [leaves, homeroom, settings] = await Promise.all([
    db.query.leaveRequests.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      limit: 30,
      columns: { id: true, type: true, status: true, dateFrom: true, dateTo: true, reason: true },
      with: { attachment: { columns: { id: true, mimeType: true, deletedAt: true } } },
    }),
    homeroomOf(studentId, today),
    getAttachmentSettings(),
  ]);
  return {
    today,
    leaves,
    sickNoteMinDays: settings.sickNoteMinDays,
    homeroom: homeroom ? { name: homeroom.name, isActive: homeroom.user.isActive } : null,
  };
};

export const actions: Actions = {
  create: async ({ locals, request }) => {
    const { user, studentId } = await requireStudent(locals);
    const formData = await request.formData();

    const parsed = leaveSchema.safeParse({
      type: formData.get("type"),
      dateFrom: formData.get("dateFrom"),
      dateTo: formData.get("dateTo"),
      reason: formData.get("reason"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;
    const file = await readUpload(formData);
    if (!file.ok) return fail(400, fieldError("attachment", file.error, formData));

    const from = dbDate(data.dateFrom);
    const to = dbDate(data.dateTo);
    const today = dbDate(schoolNow().date);

    if ((today.getTime() - from.getTime()) / DAY_MS > LEAVE_MAX_BACKDATE_DAYS) {
      return fail(
        400,
        fieldError("dateFrom", `Pengajuan paling lambat ${LEAVE_MAX_BACKDATE_DAYS} hari setelah tanggal izin.`, formData),
      );
    }
    if ((from.getTime() - today.getTime()) / DAY_MS > 30) {
      return fail(400, fieldError("dateFrom", "Pengajuan paling cepat 30 hari sebelumnya.", formData));
    }
    if ((to.getTime() - from.getTime()) / DAY_MS + 1 > LEAVE_MAX_DAYS) {
      return fail(400, fieldError("dateTo", `Satu pengajuan maksimal ${LEAVE_MAX_DAYS} hari.`, formData));
    }

    const overlap = await db.query.leaveRequests.findFirst({
      where: { studentId, status: { in: ["PENDING", "APPROVED"] }, dateFrom: { lte: to }, dateTo: { gte: from } },
      columns: { type: true },
    });
    if (overlap) {
      return fail(
        400,
        fieldError(
          "dateFrom",
          overlap.type === "DISPENSASI"
            ? "Anda sudah mendapat dispensasi pada tanggal tersebut."
            : overlap.type === "PKL"
              ? "Pada tanggal tersebut Anda tercatat sedang PKL, jadi tidak perlu mengajukan izin."
              : OVERLAP_MESSAGE,
          formData,
        ),
      );
    }

    // I4-16: sakit panjang (termasuk perpanjangan yang bersambung) wajib surat dokter. Dicek di server.
    if (data.type === "SAKIT" && !file.upload) {
      const { sickNoteMinDays } = await getAttachmentSettings();
      if ((await sickDaysWithPrevious(studentId, data.dateFrom, data.dateTo)) >= sickNoteMinDays) {
        return fail(
          400,
          fieldError("attachment", `Sakit ${sickNoteMinDays} hari sekolah atau lebih wajib melampirkan surat dokter.`, formData),
        );
      }
    }

    // File ditulis dulu, lalu pengajuan dan lampirannya disimpan sekaligus. Jika penyimpanan gagal, filenya dihapus.
    const fileName = file.upload ? await writeUpload(file.upload) : null;
    let leaveId: number;
    try {
      leaveId = await db.transaction(async (tx) => {
        await lockStudentLeaves(tx, [studentId]);
        const [leave] = await tx
          .insert(leaveRequests)
          .values({ studentId, type: data.type, dateFrom: from, dateTo: to, reason: data.reason, createdBy: user.id })
          .returning({ id: leaveRequests.id });
        if (file.upload && fileName) {
          await tx.insert(leaveAttachments).values(attachmentValues(leave.id, fileName, file.upload, user.id));
        }
        return leave.id;
      });
    } catch (err) {
      if (fileName) await removeFile(fileName);
      // Dua kiriman bersamaan sama-sama lolos pemeriksaan di atas; aturan di database menolak yang kedua.
      if (isExclusionViolation(err, "leave_requests_no_overlap"))
        return fail(400, fieldError("dateFrom", OVERLAP_MESSAGE, formData));
      throw err;
    }
    await logAudit({
      userId: user.id,
      action: "LEAVE_CREATE",
      entity: "leave_requests",
      entityId: leaveId,
      detail: { type: data.type, dateFrom: data.dateFrom, dateTo: data.dateTo, attachment: !!file.upload },
    });

    // MD-05: wali kelas yang mengonfirmasi; jika kelas belum punya wali kelas, Admin TU.
    const homeroom = await homeroomOf(studentId);
    const reviewer = homeroom?.user.isActive ? `wali kelas (${homeroom.name})` : "Admin TU";
    return { success: true, message: `Pengajuan terkirim dan menunggu konfirmasi ${reviewer}.` } satisfies FormState;
  },

  cancel: async ({ locals, request }) => {
    const { user, studentId } = await requireStudent(locals);
    const leaveId = parseId(String((await request.formData()).get("leaveId") ?? ""));
    const leave = leaveId
      ? await db.query.leaveRequests.findFirst({ where: { id: leaveId }, columns: { id: true, studentId: true, status: true } })
      : undefined;
    if (!leave || leave.studentId !== studentId) return fail(400, { message: "Pengajuan tidak ditemukan." } satisfies FormState);
    if (leave.status !== "PENDING") {
      return fail(400, { message: "Pengajuan yang sudah diproses tidak bisa dibatalkan." } satisfies FormState);
    }

    // Lampirannya ikut dihapus: baris lewat ON DELETE CASCADE, filenya di sini.
    const fileName = await attachmentFileOf(leave.id);
    // Status diperiksa lagi saat menghapus: wali kelas bisa saja menyetujui di antara pemeriksaan di atas dan baris
    // ini, dan izin yang sudah disetujui tidak boleh ikut terhapus (bug lama MG-14).
    const deleted = await db
      .delete(leaveRequests)
      .where(and(eq(leaveRequests.id, leave.id), eq(leaveRequests.status, "PENDING")))
      .returning({ id: leaveRequests.id });
    if (deleted.length === 0) {
      return fail(400, { message: "Pengajuan yang sudah diproses tidak bisa dibatalkan." } satisfies FormState);
    }
    if (fileName) await removeFile(fileName);
    await logAudit({ userId: user.id, action: "LEAVE_CANCEL", entity: "leave_requests", entityId: leave.id });
    return { success: true, message: "Pengajuan dibatalkan." } satisfies FormState;
  },

  /** I4-16: menyusulkan atau mengganti lampiran selama pengajuan belum dikonfirmasi. */
  attach: async ({ locals, request }) => {
    const { user, studentId } = await requireStudent(locals);
    const formData = await request.formData();
    const leaveId = parseId(String(formData.get("leaveId") ?? ""));
    const leave = leaveId
      ? await db.query.leaveRequests.findFirst({ where: { id: leaveId }, columns: { id: true, studentId: true, status: true } })
      : undefined;
    if (!leave || leave.studentId !== studentId) return fail(400, { message: "Pengajuan tidak ditemukan." } satisfies FormState);
    if (leave.status !== "PENDING") {
      return fail(400, { message: "Lampiran hanya bisa diubah selama pengajuan belum dikonfirmasi." } satisfies FormState);
    }
    const file = await readUpload(formData);
    if (!file.ok) return fail(400, fieldError("attachment", file.error, formData));
    if (!file.upload) return fail(400, fieldError("attachment", "Pilih foto atau file PDF surat.", formData));

    const result = await saveAttachment(leave.id, file.upload, user.id);
    if (!result.saved) {
      return fail(400, { message: "Lampiran hanya bisa diubah selama pengajuan belum dikonfirmasi." } satisfies FormState);
    }
    const { replaced } = result;
    await logAudit({
      userId: user.id,
      action: replaced ? "LEAVE_ATTACHMENT_REPLACE" : "LEAVE_ATTACHMENT_ADD",
      entity: "leave_requests",
      entityId: leave.id,
      detail: { mimeType: file.upload.type.mime, sizeBytes: file.upload.bytes.length },
    });
    return { success: true, message: replaced ? "Lampiran diganti." : "Lampiran ditambahkan." } satisfies FormState;
  },
};
