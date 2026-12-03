"use server";

// I4-04: mata pelajaran. Nama unik tanpa membedakan huruf besar dan spasi (`name_key`).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { subjectNameKey } from "@/lib/academic";
import { SUBJECT_GROUP_LABEL, subjectSchema } from "@/lib/validation/academic";

function readForm(formData: FormData, isCreate: boolean) {
  return {
    name: formData.get("name"),
    code: formData.get("code"),
    group: formData.get("group"),
    // Mapel baru selalu aktif; status hanya bisa diubah di form ubah.
    isActive: isCreate ? "on" : formData.get("isActive"),
  };
}

async function duplicateOf(name: string, exceptId?: number) {
  return prisma.subject.findFirst({
    where: { nameKey: subjectNameKey(name), id: exceptId ? { not: exceptId } : undefined },
    select: { name: true, isActive: true },
  });
}

function duplicateMessage(existing: { name: string; isActive: boolean }) {
  return `Mapel "${existing.name}" sudah ada${existing.isActive ? "" : " (nonaktif; aktifkan lagi lewat tombol Ubah di daftar mapel)"}.`;
}

export async function createSubject(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const parsed = subjectSchema.safeParse(readForm(formData, true));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;

  const existing = await duplicateOf(v.name);
  if (existing) return fieldError("name", duplicateMessage(existing), formData);

  let subject;
  try {
    subject = await prisma.subject.create({ data: { name: v.name, nameKey: subjectNameKey(v.name), code: v.code ?? null, group: v.group } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fieldError("name", `Mapel "${v.name}" sudah ada.`, formData);
    }
    throw error;
  }
  await logAudit({ userId: admin.id, action: "SUBJECT_CREATE", entity: "subjects", entityId: subject.id, detail: v });
  await setFlash(`Mapel ${v.name} (${SUBJECT_GROUP_LABEL[v.group]}) ditambahkan dan bisa dipilih di form jadwal.`);
  revalidatePath("/admin", "layout");
  redirect("/admin/mapel");
}

export async function updateSubject(subjectId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const before = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!before) return { message: "Mapel tidak ditemukan." };
  const parsed = subjectSchema.safeParse(readForm(formData, false));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;

  const existing = await duplicateOf(v.name, subjectId);
  if (existing) return fieldError("name", duplicateMessage(existing), formData);

  await prisma.subject.update({
    where: { id: subjectId },
    data: { name: v.name, nameKey: subjectNameKey(v.name), code: v.code ?? null, group: v.group, isActive: v.isActive },
  });
  await logAudit({
    userId: admin.id,
    action: "SUBJECT_UPDATE",
    entity: "subjects",
    entityId: subjectId,
    detail: { before: { name: before.name, code: before.code, group: before.group, isActive: before.isActive }, after: v },
  });
  const status = before.isActive === v.isActive ? "" : v.isActive ? " Mapel aktif lagi dan bisa dipilih di form jadwal." : " Mapel dinonaktifkan dan tidak muncul lagi di form jadwal; jadwal yang sudah ada tetap berjalan.";
  await setFlash(`Mapel ${v.name} disimpan.${status}`);
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
  redirect("/admin/mapel");
}

export async function deleteSubject(subjectId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const subject = await prisma.subject.findUnique({ where: { id: subjectId }, include: { _count: { select: { schedules: true } } } });
  if (!subject) return { message: "Mapel tidak ditemukan." };
  if (subject._count.schedules > 0) {
    return { message: `Mapel ${subject.name} dipakai ${subject._count.schedules} jadwal, jadi tidak bisa dihapus. Nonaktifkan saja lewat form di atas.` };
  }

  await prisma.subject.delete({ where: { id: subjectId } });
  await logAudit({ userId: admin.id, action: "SUBJECT_DELETE", entity: "subjects", entityId: subjectId, detail: { name: subject.name } });
  await setFlash(`Mapel ${subject.name} dihapus.`);
  revalidatePath("/admin", "layout");
  redirect("/admin/mapel");
}
