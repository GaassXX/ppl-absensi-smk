// S1-05: ubah guru dan status akunnya (MG-10), dari src/app/admin/guru/[id]/page.tsx dan
// `updateTeacher` di src/app/admin/guru/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { eq } from "drizzle-orm";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { setUserActive } from "#lib/server/account.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { hashPassword } from "#lib/server/password.js";
import { schedules, teachers, users } from "#lib/server/schema.js";
import { teacherUpdateSchema } from "#lib/validation/master-data.js";
import { findTeacherConflict, readTeacherForm } from "../teacher.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findTeacher = (id: number) =>
  db.query.teachers.findFirst({
    where: { id },
    columns: { id: true, userId: true, nip: true, name: true },
    with: { user: { columns: { id: true, username: true, isActive: true } } },
  });

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const teacher = found(
    await db.query.teachers.findFirst({
      where: { id },
      columns: { id: true, nip: true, name: true },
      with: { user: { columns: { username: true, isActive: true } } },
      extras: { scheduleCount: (t) => db.$count(schedules, eq(schedules.teacherId, t.id)) },
    }),
  );
  return { teacher };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const teacherId = requireId(params.id);
    const existing = await findTeacher(teacherId);
    if (!existing) return fail(404, { message: "Data guru tidak ditemukan." } satisfies FormState);

    const formData = await request.formData();
    const parsed = teacherUpdateSchema.safeParse(readTeacherForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const conflict = await findTeacherConflict(data.nip, data.username, teacherId, existing.userId);
    if (conflict) return fail(400, fieldError(conflict.field, conflict.message, formData));

    const passwordHash = data.password ? await hashPassword(data.password) : undefined;

    // Pengganti `user: { update: ... }` bersarang di Prisma: dua update dalam satu transaksi.
    await db.transaction(async (tx) => {
      await tx.update(teachers).set({ nip: data.nip, name: data.name }).where(eq(teachers.id, teacherId));
      await tx
        .update(users)
        .set({ username: data.username, ...(passwordHash && { passwordHash }) })
        .where(eq(users.id, existing.userId));
    });

    await logAudit({
      userId: admin.id,
      action: "TEACHER_UPDATE",
      entity: "teachers",
      entityId: teacherId,
      detail: {
        before: { nip: existing.nip, name: existing.name, username: existing.user.username },
        after: { nip: data.nip, name: data.name, username: data.username },
        passwordReset: !!passwordHash,
      },
    });
    setFlash(`Data ${data.name} disimpan.${passwordHash ? " Password diganti." : ""}`);
    redirect(303, "/admin/guru");
  },

  setActive: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const teacher = await findTeacher(requireId(params.id));
    if (!teacher) return fail(404, { message: "Data guru tidak ditemukan." } satisfies FormState);
    return setUserActive(admin, teacher.userId, await request.formData());
  },
};
