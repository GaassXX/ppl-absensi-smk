// Data guru (S1-05, MG-10), dari src/app/admin/guru/actions.ts. Bagian yang dipakai form tambah dan ubah.
import { db } from "#lib/server/db.js";

export function readTeacherForm(formData: FormData) {
  return {
    nip: formData.get("nip"),
    name: formData.get("name"),
    username: formData.get("username"),
    password: formData.get("password"),
  };
}

export async function findTeacherConflict(nip: string, username: string, exceptTeacherId?: number, exceptUserId?: number) {
  const [byNip, byUsername] = await Promise.all([
    db.query.teachers.findFirst({ where: { nip }, columns: { id: true } }),
    db.query.users.findFirst({ where: { username }, columns: { id: true } }),
  ]);
  if (byNip && byNip.id !== exceptTeacherId) return { field: "nip", message: "NIP sudah terdaftar." };
  if (byUsername && byUsername.id !== exceptUserId) return { field: "username", message: "Username sudah dipakai." };
  return null;
}
