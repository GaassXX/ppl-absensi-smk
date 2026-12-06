// MD-08: akun Guru BK (MG-10), dari src/app/admin/bk/actions.ts. Guru BK hanya bisa melihat data
// kehadiran dan menulis catatan tindak lanjut. Bagian yang dipakai form tambah dan ubah.
import { db } from "#lib/server/db.js";

export function readCounselorForm(formData: FormData) {
  return {
    nip: formData.get("nip"),
    name: formData.get("name"),
    username: formData.get("username"),
    password: formData.get("password"),
  };
}

export async function findCounselorConflict(nip: string, username: string, exceptCounselorId?: number, exceptUserId?: number) {
  const [byNip, byUsername] = await Promise.all([
    db.query.counselors.findFirst({ where: { nip }, columns: { id: true } }),
    db.query.users.findFirst({ where: { username }, columns: { id: true } }),
  ]);
  if (byNip && byNip.id !== exceptCounselorId) return { field: "nip", message: "NIP sudah terdaftar." };
  if (byUsername && byUsername.id !== exceptUserId) return { field: "username", message: "Username sudah dipakai." };
  return null;
}
