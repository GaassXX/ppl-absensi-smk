// Data orang tua (S1-06, MG-10), dari src/app/admin/orang-tua/actions.ts. Bagian yang dipakai form tambah dan ubah.
import { STUDENT_STATUS_LABEL } from "#lib/validation/master-data.js";
import type { StudentStatus } from "#lib/enums.js";
import { db } from "#lib/server/db.js";

export function readParentForm(formData: FormData) {
  return {
    name: formData.get("name"),
    username: formData.get("username"),
    password: formData.get("password"),
  };
}

export async function usernameTaken(username: string, exceptUserId?: number) {
  const user = await db.query.users.findFirst({ where: { username }, columns: { id: true } });
  return !!user && user.id !== exceptUserId;
}

/** Kelas anak hari ini, atau statusnya jika belum/tidak punya kelas. */
export function childClassLabel(student: { id: number; status: StudentStatus }, classOf: Map<number, string>) {
  return classOf.get(student.id) ?? (student.status === "AKTIF" ? "belum ada kelas" : STUDENT_STATUS_LABEL[student.status]);
}
