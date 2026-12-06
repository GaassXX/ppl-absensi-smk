// I4-04: mata pelajaran (MG-09), dari src/app/admin/mapel/actions.ts. Bagian yang dipakai form tambah dan ubah.
// Nama unik tanpa membedakan huruf besar dan spasi (`name_key`).
import { EmptyFilter } from "drizzle-orm";
import { subjectNameKey } from "#lib/academic.js";
import { db } from "#lib/server/db.js";

export function readSubjectForm(formData: FormData, isCreate: boolean) {
  return {
    name: formData.get("name"),
    code: formData.get("code"),
    group: formData.get("group"),
    // Mapel baru selalu aktif; status hanya bisa diubah di form ubah.
    isActive: isCreate ? "on" : formData.get("isActive"),
  };
}

/** Mapel lain dengan nama yang sama (tanpa membedakan huruf besar dan spasi). */
export function duplicateSubject(name: string, exceptId?: number) {
  return db.query.subjects.findFirst({
    // Berbeda dengan Prisma, `undefined` di filter Drizzle membuat query gagal. EmptyFilter berarti "lewati".
    where: { nameKey: subjectNameKey(name), id: exceptId ? { ne: exceptId } : EmptyFilter },
    columns: { name: true, isActive: true },
  });
}

export function duplicateMessage(existing: { name: string; isActive: boolean }) {
  return `Mapel "${existing.name}" sudah ada${existing.isActive ? "" : " (nonaktif; aktifkan lagi lewat tombol Ubah di daftar mapel)"}.`;
}
