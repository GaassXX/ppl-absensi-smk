// S1-06: tambah orang tua (MG-10), dari `createParent` di src/app/admin/orang-tua/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { fieldError, invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { hashPassword } from "#lib/server/password.js";
import { parents, users } from "#lib/server/schema.js";
import { parentCreateSchema } from "#lib/validation/master-data.js";
import { readParentForm, usernameTaken } from "../parent.server.js";
import type { Actions } from "./$types";

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = parentCreateSchema.safeParse(readParentForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    if (await usernameTaken(data.username)) return fail(400, fieldError("username", "Username sudah dipakai.", formData));

    const passwordHash = await hashPassword(data.password);
    const parent = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ username: data.username, role: "PARENT", passwordHash })
        .returning({ id: users.id });
      const [parent] = await tx.insert(parents).values({ userId: user.id, name: data.name }).returning();
      return parent;
    });

    await logAudit({
      userId: admin.id,
      action: "PARENT_CREATE",
      entity: "parents",
      entityId: parent.id,
      detail: { name: parent.name, username: data.username },
    });
    setFlash(
      `Orang tua ${data.name} ditambahkan dan bisa login dengan username ${data.username}. Hubungkan ke anaknya lewat halaman siswa, isian Orang tua / wali.`,
    );
    redirect(303, "/admin/orang-tua");
  },
};
