// Query bersama untuk pilihan di form data master, dari src/lib/queries/master-data.ts.
// Pemanggil wajib sudah memanggil requireRole.
import { db } from "../db.js";

/** Mapel aktif untuk form jadwal, ditambah mapel nonaktif yang sedang dipakai (`includeId`). */
export async function getSubjectOptions(includeId?: number) {
  const subjects = await db.query.subjects.findMany({
    where: { OR: [{ isActive: true }, ...(includeId ? [{ id: includeId }] : [])] },
    orderBy: { name: "asc" },
    columns: { id: true, name: true, isActive: true },
  });
  return subjects.map((s) => ({ value: s.id, label: s.isActive ? s.name : `${s.name} (nonaktif)` }));
}

export async function getParentOptions() {
  const parents = await db.query.parents.findMany({
    orderBy: { name: "asc" },
    columns: { id: true, name: true },
    with: { user: { columns: { username: true, isActive: true } } },
  });
  return parents.map((p) => ({
    value: p.id,
    label: `${p.name} (${p.user.username})${p.user.isActive ? "" : " - nonaktif"}`,
  }));
}

export async function getTeacherOptions() {
  const teachers = await db.query.teachers.findMany({
    // Filter lewat relasi `user` (Prisma: `where: { user: { isActive: true } }`) menjadi EXISTS.
    where: { user: { isActive: true } },
    orderBy: { name: "asc" },
    columns: { id: true, name: true, nip: true },
  });
  return teachers.map((t) => ({ value: t.id, label: `${t.name} (${t.nip})` }));
}
