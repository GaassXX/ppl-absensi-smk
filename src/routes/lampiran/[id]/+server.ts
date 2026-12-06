// I4-16: membuka file lampiran surat izin. File tidak disajikan dari folder publik; setiap permintaan diperiksa
// hak aksesnya di sini (canViewAttachment). Lampiran yang tidak ada, sudah dihapus, atau bukan hak pengguna
// sama-sama mendapat 404, supaya keberadaannya tidak bisa ditebak.
import { error, redirect } from "@sveltejs/kit";
import { isoDate } from "#lib/academic.js";
import { canViewAttachment, readAttachmentFile } from "#lib/server/attachments.js";
import { db } from "#lib/server/db.js";
import { requireId } from "#lib/server/params.js";
import type { RequestHandler } from "./$types";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };

export const GET: RequestHandler = async ({ locals, params }) => {
  const user = locals.user;
  if (!user) redirect(303, "/login");
  const id = requireId(params.id);

  const attachment = await db.query.leaveAttachments.findFirst({
    where: { id, deletedAt: { isNull: true } },
    columns: { fileName: true, mimeType: true },
    with: { leaveRequest: { columns: { studentId: true, dateFrom: true } } },
  });
  if (
    !attachment ||
    !(await canViewAttachment(user, attachment.leaveRequest.studentId, isoDate(attachment.leaveRequest.dateFrom)))
  ) {
    error(404, "Lampiran tidak ditemukan");
  }
  const file = await readAttachmentFile(attachment.fileName);
  if (!file) error(404, "Lampiran tidak ditemukan");

  return new Response(new Uint8Array(file), {
    headers: {
      "content-type": attachment.mimeType,
      "content-length": String(file.length),
      // Dibuka di browser (diperbesar tanpa mengunduh). Nama file tidak memuat nama siswa.
      "content-disposition": `inline; filename="lampiran-${id}.${EXTENSIONS[attachment.mimeType] ?? "bin"}"`,
      // Data pribadi: jangan disimpan di cache bersama, dan selalu ambil versi terbaru setelah diganti.
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
};
