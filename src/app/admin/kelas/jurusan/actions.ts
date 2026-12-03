"use server";

// I4-03: jurusan (kode dan nama), dipakai untuk menyusun nama kelas.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { majorSchema } from "@/lib/validation/academic";

function readForm(formData: FormData) {
  return { code: formData.get("code"), name: formData.get("name") };
}

function duplicate(error: unknown, code: string, formData: FormData) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return fieldError("code", `Kode jurusan ${code} sudah dipakai.`, formData);
  }
  throw error;
}

/** Tambah jurusan dari form di halaman daftar; form dikosongkan setelah berhasil. */
export async function createMajor(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const parsed = majorSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;

  let major;
  try {
    major = await prisma.major.create({ data: v });
  } catch (error) {
    return duplicate(error, v.code, formData);
  }
  await logAudit({ userId: admin.id, action: "MAJOR_CREATE", entity: "majors", entityId: major.id, detail: v });
  revalidatePath("/admin", "layout");
  return { success: true, message: `Jurusan ${v.code} (${v.name}) ditambahkan.` };
}

export async function updateMajor(majorId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const existing = await prisma.major.findUnique({ where: { id: majorId } });
  if (!existing) return { message: "Jurusan tidak ditemukan." };
  const parsed = majorSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;

  try {
    await prisma.major.update({ where: { id: majorId }, data: v });
  } catch (error) {
    return duplicate(error, v.code, formData);
  }
  await logAudit({
    userId: admin.id,
    action: "MAJOR_UPDATE",
    entity: "majors",
    entityId: majorId,
    detail: { before: { code: existing.code, name: existing.name }, after: v },
  });
  // Nama kelas tidak ikut berubah otomatis: kelas lama tetap memakai nama yang sudah dipakai di rapor.
  await setFlash(
    existing.code !== v.code
      ? `Jurusan ${v.code} (${v.name}) disimpan. Nama kelas yang sudah ada tetap memakai kode ${existing.code}; ubah lewat halaman Kelas jika perlu.`
      : `Jurusan ${v.code} (${v.name}) disimpan.`,
  );
  revalidatePath("/admin", "layout");
  redirect("/admin/kelas/jurusan");
}

export async function deleteMajor(majorId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const major = await prisma.major.findUnique({ where: { id: majorId }, include: { _count: { select: { classes: true } } } });
  if (!major) return { message: "Jurusan tidak ditemukan." };
  if (major._count.classes > 0) return { message: `Jurusan ${major.code} sudah dipakai ${major._count.classes} kelas, jadi tidak bisa dihapus.` };

  await prisma.major.delete({ where: { id: majorId } });
  await logAudit({ userId: admin.id, action: "MAJOR_DELETE", entity: "majors", entityId: majorId, detail: { code: major.code, name: major.name } });
  await setFlash(`Jurusan ${major.code} (${major.name}) dihapus.`);
  revalidatePath("/admin", "layout");
  redirect("/admin/kelas/jurusan");
}
