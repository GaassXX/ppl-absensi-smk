"use server";

// MD-08: akun Guru BK. Guru BK hanya bisa melihat data kehadiran dan menulis catatan tindak lanjut.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/password";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { setFlash } from "@/lib/flash";
import { counselorCreateSchema, counselorUpdateSchema } from "@/lib/validation/master-data";

function readForm(formData: FormData) {
  return {
    nip: formData.get("nip"),
    name: formData.get("name"),
    username: formData.get("username"),
    password: formData.get("password"),
  };
}

async function findConflict(nip: string, username: string, exceptCounselorId?: number, exceptUserId?: number) {
  const [byNip, byUsername] = await Promise.all([
    prisma.counselor.findUnique({ where: { nip }, select: { id: true } }),
    prisma.user.findUnique({ where: { username }, select: { id: true } }),
  ]);
  if (byNip && byNip.id !== exceptCounselorId) return { field: "nip", message: "NIP sudah terdaftar." };
  if (byUsername && byUsername.id !== exceptUserId) return { field: "username", message: "Username sudah dipakai." };
  return null;
}

export async function createCounselor(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = counselorCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  const conflict = await findConflict(data.nip, data.username);
  if (conflict) return fieldError(conflict.field, conflict.message, formData);

  const counselor = await prisma.counselor.create({
    data: {
      nip: data.nip,
      name: data.name,
      user: { create: { username: data.username, role: "COUNSELOR", passwordHash: await hashPassword(data.password) } },
    },
  });
  await logAudit({
    userId: admin.id,
    action: "COUNSELOR_CREATE",
    entity: "counselors",
    entityId: counselor.id,
    detail: { nip: counselor.nip, name: counselor.name, username: data.username },
  });

  await setFlash(`Guru BK ${data.name} ditambahkan dan bisa login dengan username ${data.username}.`);
  revalidatePath("/admin/bk");
  redirect("/admin/bk");
}

export async function updateCounselor(counselorId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.counselor.findUnique({ where: { id: counselorId }, include: { user: { select: { id: true, username: true } } } });
  if (!existing) return { message: "Data Guru BK tidak ditemukan." };

  const parsed = counselorUpdateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  const conflict = await findConflict(data.nip, data.username, counselorId, existing.userId);
  if (conflict) return fieldError(conflict.field, conflict.message, formData);

  const passwordHash = data.password ? await hashPassword(data.password) : undefined;
  await prisma.counselor.update({
    where: { id: counselorId },
    data: { nip: data.nip, name: data.name, user: { update: { username: data.username, ...(passwordHash && { passwordHash }) } } },
  });
  await logAudit({
    userId: admin.id,
    action: "COUNSELOR_UPDATE",
    entity: "counselors",
    entityId: counselorId,
    detail: {
      before: { nip: existing.nip, name: existing.name, username: existing.user.username },
      after: { nip: data.nip, name: data.name, username: data.username },
      passwordReset: !!passwordHash,
    },
  });

  await setFlash(`Data ${data.name} disimpan.${passwordHash ? " Password diganti." : ""}`);
  revalidatePath("/admin/bk", "layout");
  redirect("/admin/bk");
}
