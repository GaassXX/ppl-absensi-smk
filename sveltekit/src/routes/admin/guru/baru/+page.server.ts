// S1-05: tambah guru (MG-10), dari `createTeacher` di src/app/admin/guru/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { hashPassword } from "#lib/server/password.js";
import { teachers, users } from "#lib/server/schema.js";
import { teacherCreateSchema } from "#lib/validation/master-data.js";
import { findTeacherConflict, readTeacherForm } from "../teacher.server.js";
import type { Actions } from "./$types";

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = teacherCreateSchema.safeParse(readTeacherForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const conflict = await findTeacherConflict(data.nip, data.username);
    if (conflict) return fail(400, fieldError(conflict.field, conflict.message, formData));

    // Prisma membuat akun dan data guru dalam satu perintah bersarang, otomatis satu transaksi.
    // Di Drizzle menjadi dua insert yang dibungkus transaksi, supaya tidak tersisa akun tanpa data guru.
    const passwordHash = await hashPassword(data.password);
    const teacher = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ username: data.username, role: "TEACHER", passwordHash })
        .returning({ id: users.id });
      const [teacher] = await tx.insert(teachers).values({ userId: user.id, nip: data.nip, name: data.name }).returning();
      return teacher;
    });

    await logAudit({
      userId: admin.id,
      action: "TEACHER_CREATE",
      entity: "teachers",
      entityId: teacher.id,
      detail: { nip: teacher.nip, name: teacher.name, username: data.username },
    });
    setFlash(
      `Guru ${data.name} ditambahkan dan bisa login dengan username ${data.username}. Atur jadwal mengajarnya di menu Jadwal, dan wali kelas di menu Kelas.`,
    );
    redirect(303, "/admin/guru");
  },
};
