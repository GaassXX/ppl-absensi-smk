"use server";

// MD-03: Admin TU menetapkan wali kelas per kelas (tabel homerooms).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/forms";
import { getClassNames } from "@/lib/queries/master-data";

const teacherIdSchema = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z.coerce.number().int().positive().nullable(),
);

export async function setHomeroom(className: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  if (!(await getClassNames()).includes(className)) return { message: "Kelas tidak ditemukan." };

  const parsed = teacherIdSchema.safeParse(formData.get("teacherId"));
  if (!parsed.success) return { message: "Pilihan guru tidak valid." };
  const teacherId = parsed.data;

  const existing = await prisma.homeroom.findUnique({ where: { className }, include: { teacher: { select: { name: true } } } });

  if (teacherId === null) {
    if (!existing) return { success: true, message: "Kelas ini memang belum punya wali kelas." };
    await prisma.homeroom.delete({ where: { className } });
    await logAudit({ userId: admin.id, action: "HOMEROOM_UNSET", entity: "homerooms", entityId: existing.id, detail: { className, before: existing.teacher.name } });
  } else {
    const teacher = await prisma.teacher.findFirst({ where: { id: teacherId, user: { isActive: true } }, select: { id: true, name: true } });
    if (!teacher) return { message: "Guru tidak ditemukan atau sudah nonaktif." };
    if (existing?.teacherId === teacherId) return { success: true, message: "Tidak ada perubahan." };
    const homeroom = await prisma.homeroom.upsert({
      where: { className },
      update: { teacherId },
      create: { className, teacherId },
    });
    await logAudit({
      userId: admin.id,
      action: "HOMEROOM_SET",
      entity: "homerooms",
      entityId: homeroom.id,
      detail: { className, before: existing?.teacher.name ?? null, after: teacher.name },
    });
  }

  revalidatePath("/admin/wali-kelas");
  revalidatePath("/guru", "layout");
  return { success: true, message: teacherId === null ? `Wali kelas ${className} dihapus.` : `Wali kelas ${className} disimpan.` };
}
