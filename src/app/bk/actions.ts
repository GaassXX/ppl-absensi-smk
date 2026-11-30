"use server";

// MD-10: catatan tindak lanjut Guru BK per siswa. Hanya terlihat oleh Guru BK dan wali kelas siswa.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { counselingNoteSchema } from "@/lib/validation/attendance";
import { schoolNow } from "@/lib/attendance/server";

async function requireCounselor() {
  const user = await requireRole("COUNSELOR");
  const counselor = await prisma.counselor.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!counselor) redirect("/login");
  return { user, counselorId: counselor.id };
}

export async function createCounselingNote(studentId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const { user, counselorId } = await requireCounselor();
  const parsed = counselingNoteSchema.safeParse({ date: formData.get("date"), note: formData.get("note"), status: formData.get("status") });
  if (!parsed.success) return invalidForm(parsed.error, formData);
  if (parsed.data.date > schoolNow().date) return fieldError("date", "Tanggal tidak boleh setelah hari ini.", formData);

  const student = await prisma.student.findUnique({ where: { id: studentId }, select: { id: true } });
  if (!student) return { message: "Siswa tidak ditemukan." };

  const note = await prisma.counselingNote.create({
    data: { studentId, counselorId, date: new Date(`${parsed.data.date}T00:00:00Z`), note: parsed.data.note, status: parsed.data.status },
  });
  // Isi catatan tidak disalin ke audit log karena bersifat pribadi.
  await logAudit({ userId: user.id, action: "COUNSELING_NOTE_CREATE", entity: "counseling_notes", entityId: note.id, detail: { studentId, status: note.status } });

  revalidatePath(`/bk/siswa/${studentId}`);
  revalidatePath("/bk", "layout");
  revalidatePath("/guru/kelas", "layout");
  return { success: true, message: "Catatan disimpan.", values: {} };
}

export async function setCounselingNoteStatus(noteId: number, status: "DIPROSES" | "SELESAI"): Promise<FormState> {
  const { user } = await requireCounselor();
  const note = await prisma.counselingNote.findUnique({ where: { id: noteId }, select: { id: true, studentId: true, status: true } });
  if (!note) return { message: "Catatan tidak ditemukan." };
  if (note.status === status) return { success: true, message: "Tidak ada perubahan." };

  await prisma.counselingNote.update({ where: { id: noteId }, data: { status } });
  await logAudit({ userId: user.id, action: "COUNSELING_NOTE_STATUS", entity: "counseling_notes", entityId: noteId, detail: { before: note.status, after: status } });

  revalidatePath(`/bk/siswa/${note.studentId}`);
  revalidatePath("/bk", "layout");
  revalidatePath("/guru/kelas", "layout");
  return { success: true, message: status === "SELESAI" ? "Catatan ditandai selesai." : "Catatan dibuka kembali." };
}
