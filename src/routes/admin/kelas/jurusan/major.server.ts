// I4-03: jurusan (MG-09), dari src/app/admin/kelas/jurusan/actions.ts. Bagian yang dipakai form tambah dan ubah.
import { fail } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { fieldError } from "#lib/forms.js";
import { db } from "#lib/server/db.js";
import { isUniqueViolation } from "#lib/server/db-errors.js";
import { classes, majors } from "#lib/server/schema.js";

export function readMajorForm(formData: FormData) {
  return { code: formData.get("code"), name: formData.get("name") };
}

/** Kode jurusan kembar (unique `majors_code_key`) menjadi pesan di isian kode. Error lain dilempar lagi. */
export function duplicateCode(error: unknown, code: string, formData: FormData) {
  if (isUniqueViolation(error)) return fail(400, fieldError("code", `Kode jurusan ${code} sudah dipakai.`, formData));
  throw error;
}

/** Jumlah kelas yang memakai jurusan, untuk `extras` di relational query. */
export const classCount = (t: typeof majors) => db.$count(classes, eq(classes.majorId, t.id));
