// Query bersama untuk pilihan di form data master. Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import { prisma } from "@/lib/prisma";

/** Mapel aktif untuk form jadwal, ditambah mapel nonaktif yang sedang dipakai (`includeId`). */
export async function getSubjectOptions(includeId?: number) {
  const subjects = await prisma.subject.findMany({
    where: { OR: [{ isActive: true }, ...(includeId ? [{ id: includeId }] : [])] },
    orderBy: { name: "asc" },
    select: { id: true, name: true, isActive: true },
  });
  return subjects.map((s) => ({ value: s.id, label: s.isActive ? s.name : `${s.name} (nonaktif)` }));
}

export async function getParentOptions() {
  const parents = await prisma.parent.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, user: { select: { username: true, isActive: true } } },
  });
  return parents.map((p) => ({
    value: p.id,
    label: `${p.name} (${p.user.username})${p.user.isActive ? "" : " - nonaktif"}`,
  }));
}

export async function getTeacherOptions() {
  const teachers = await prisma.teacher.findMany({
    where: { user: { isActive: true } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, nip: true },
  });
  return teachers.map((t) => ({ value: t.id, label: `${t.name} (${t.nip})` }));
}
