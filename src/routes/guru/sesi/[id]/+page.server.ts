// FR-04/FR-13: layar sesi guru (MG-13), dari src/app/guru/sesi/[id]/page.tsx dan `closeSession` di
// src/app/guru/actions.ts: QR Code absensi, jam penting sesi, dan daftar hadir yang diperbarui otomatis.
import { error, fail } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { buildAttendanceUrl } from "#lib/attendance/rules.js";
import { SESSION_SOURCE_WITH } from "#lib/attendance/source.js";
import type { FormState } from "#lib/forms.js";
import { cancelManualAttendance, recordManualAttendance } from "#lib/server/attendance/manual.js";
import { getSessionPageData } from "#lib/server/attendance/session-page.js";
import { getAppOrigin } from "#lib/server/attendance/session.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import { requireId } from "#lib/server/params.js";
import { attendanceSessions } from "#lib/server/schema.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const user = requireRole(locals, "TEACHER");
  const id = requireId(params.id);
  const session = await db.query.attendanceSessions.findFirst({
    where: { id },
    with: { ...SESSION_SOURCE_WITH, teacher: { columns: { userId: true } } },
  });
  // Guru hanya bisa melihat sesinya sendiri.
  if (!session || session.teacher.userId !== user.id) error(404, "Halaman tidak ditemukan");

  const data = await getSessionPageData(session);
  // Isi QR: alamat halaman absen siswa beserta token, sehingga bisa dipindai juga dengan aplikasi kamera HP.
  // Gambarnya dibuat di server (data URL), sama seperti di aplikasi lama.
  const qrImage = data.open
    ? await QRCode.toDataURL(buildAttendanceUrl(getAppOrigin(url), session.qrToken), {
        width: 640,
        margin: 1,
        errorCorrectionLevel: "M",
      })
    : null;
  // Sesi yang sedang berjalan dikelola dari Beranda, sesi yang sudah selesai dicari di Riwayat Sesi. Menu yang
  // menyala dan tautan kembali di halaman ini mengikuti hal itu.
  const navActive = data.open ? "/guru" : "/guru/sesi";
  return { ...data, qrImage, navActive };
};

export const actions: Actions = {
  close: async ({ locals, params }) => {
    const { user, teacherId } = await requireTeacher(locals);
    const id = requireId(params.id);
    const session = await db.query.attendanceSessions.findFirst({ where: { id }, columns: { teacherId: true, status: true } });
    if (!session || session.teacherId !== teacherId) return fail(404, { message: "Sesi tidak ditemukan." } satisfies FormState);
    if (session.status === "CLOSED") return { success: true, message: "Sesi sudah ditutup." } satisfies FormState;

    await db.update(attendanceSessions).set({ status: "CLOSED" }).where(eq(attendanceSessions.id, id));
    await logAudit({ userId: user.id, action: "SESSION_CLOSE", entity: "attendance_sessions", entityId: id });
    return { success: true, message: "Sesi ditutup. QR Code tidak bisa dipakai lagi." } satisfies FormState;
  },

  manual: async ({ locals, params, request }) =>
    recordManualAttendance(requireRole(locals, "TEACHER"), requireId(params.id), await request.formData()),

  cancelManual: async ({ locals, request }) => cancelManualAttendance(requireRole(locals, "TEACHER"), await request.formData()),
};
