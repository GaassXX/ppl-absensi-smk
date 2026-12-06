// MD-08: tambah akun Guru BK (MG-10), dari `createCounselor` di src/app/admin/bk/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { hashPassword } from "#lib/server/password.js";
import { counselors, users } from "#lib/server/schema.js";
import { counselorCreateSchema } from "#lib/validation/master-data.js";
import { findCounselorConflict, readCounselorForm } from "../counselor.server.js";
import type { Actions } from "./$types";

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = counselorCreateSchema.safeParse(readCounselorForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const conflict = await findCounselorConflict(data.nip, data.username);
    if (conflict) return fail(400, fieldError(conflict.field, conflict.message, formData));

    const passwordHash = await hashPassword(data.password);
    const counselor = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ username: data.username, role: "COUNSELOR", passwordHash })
        .returning({ id: users.id });
      const [counselor] = await tx.insert(counselors).values({ userId: user.id, nip: data.nip, name: data.name }).returning();
      return counselor;
    });

    await logAudit({
      userId: admin.id,
      action: "COUNSELOR_CREATE",
      entity: "counselors",
      entityId: counselor.id,
      detail: { nip: counselor.nip, name: counselor.name, username: data.username },
    });
    setFlash(`Guru BK ${data.name} ditambahkan dan bisa login dengan username ${data.username}.`);
    redirect(303, "/admin/bk");
  },
};
