// Detail siswa untuk Guru BK: riwayat kehadiran dan catatan tindak lanjut (MD-10, MG-14), dari
// src/app/bk/siswa/[id]/page.tsx dan src/app/bk/actions.ts. Catatan hanya terlihat oleh Guru BK dan wali kelas siswa.
import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { dbDate } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { studentHistoryView } from "#lib/server/attendance/history.js";
import { getStudentReport, parsePeriod } from "#lib/server/attendance/report.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getHomeroomTeacher } from "#lib/server/homeroom.js";
import { found, requireId } from "#lib/server/params.js";
import { getStudentClassOn } from "#lib/server/queries/academic.js";
import { counselingNotes } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { counselingNoteSchema } from "#lib/validation/attendance.js";
import type { Actions, PageServerLoad } from "./$types";

const STATUSES = ["DIPROSES", "SELESAI"] as const;

async function requireCounselor(locals: App.Locals) {
  const user = requireRole(locals, "COUNSELOR");
  const counselor = await db.query.counselors.findFirst({ where: { userId: user.id }, columns: { id: true } });
  if (!counselor) redirect(303, "/login");
  return { user, counselorId: counselor.id };
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
  requireRole(locals, "COUNSELOR");
  const id = requireId(params.id);
  const today = schoolNow().date;
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), today);

  const report = found(await getStudentReport(id, from, to));
  const currentClass = await getStudentClassOn(id, today);
  const [notes, homeroom, parent] = await Promise.all([
    db.query.counselingNotes.findMany({
      where: { studentId: id },
      orderBy: { date: "desc", id: "desc" },
      columns: { id: true, date: true, note: true, status: true },
      with: { counselor: { columns: { name: true } } },
    }),
    currentClass ? getHomeroomTeacher(currentClass.id) : null,
    db.query.students.findFirst({ where: { id }, columns: {}, with: { parent: { columns: { name: true } } } }),
  ]);

  return {
    today,
    from,
    to,
    name: report.student.name,
    description: `NIS ${report.student.nis} · ${currentClass?.name ?? "tidak terdaftar di kelas"} · wali kelas: ${homeroom?.name ?? "belum diatur"} · orang tua: ${parent?.parent?.name ?? "belum terhubung"}`,
    history: studentHistoryView(report),
    notes,
  };
};

export const actions: Actions = {
  create: async ({ locals, params, request }) => {
    const { user, counselorId } = await requireCounselor(locals);
    const studentId = requireId(params.id);
    const formData = await request.formData();
    const parsed = counselingNoteSchema.safeParse({
      date: formData.get("date"),
      note: formData.get("note"),
      status: formData.get("status"),
    });
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    if (parsed.data.date > schoolNow().date)
      return fail(400, fieldError("date", "Tanggal tidak boleh setelah hari ini.", formData));

    const student = await db.query.students.findFirst({ where: { id: studentId }, columns: { id: true } });
    if (!student) return fail(400, { message: "Siswa tidak ditemukan." } satisfies FormState);

    // `updated_at` diisi `$onUpdate` di skema, juga saat insert (pengganti `@updatedAt` Prisma).
    const [note] = await db
      .insert(counselingNotes)
      .values({ studentId, counselorId, date: dbDate(parsed.data.date), note: parsed.data.note, status: parsed.data.status })
      .returning({ id: counselingNotes.id, status: counselingNotes.status });
    // Isi catatan tidak disalin ke audit log karena bersifat pribadi.
    await logAudit({
      userId: user.id,
      action: "COUNSELING_NOTE_CREATE",
      entity: "counseling_notes",
      entityId: note.id,
      detail: { studentId, status: note.status },
    });
    return { success: true, message: "Catatan disimpan." } satisfies FormState;
  },

  /** Pengganti `setCounselingNoteStatus.bind(null, id, status)`: id catatan dan status baru dari isian tersembunyi. */
  setStatus: async ({ locals, request }) => {
    const { user } = await requireCounselor(locals);
    const formData = await request.formData();
    const noteId = parseId(String(formData.get("noteId") ?? ""));
    const status = STATUSES.find((s) => s === formData.get("status"));
    const note =
      noteId && status
        ? await db.query.counselingNotes.findFirst({ where: { id: noteId }, columns: { id: true, status: true } })
        : undefined;
    if (!note || !status) return fail(400, { message: "Catatan tidak ditemukan." } satisfies FormState);
    if (note.status === status) return { success: true, message: "Tidak ada perubahan." } satisfies FormState;

    await db.update(counselingNotes).set({ status }).where(eq(counselingNotes.id, note.id));
    await logAudit({
      userId: user.id,
      action: "COUNSELING_NOTE_STATUS",
      entity: "counseling_notes",
      entityId: note.id,
      detail: { before: note.status, after: status },
    });
    return {
      success: true,
      message: status === "SELESAI" ? "Catatan ditandai selesai." : "Catatan dibuka kembali.",
    } satisfies FormState;
  },
};
