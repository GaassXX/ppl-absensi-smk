// S1-06: ubah orang tua dan status akunnya (MG-10), dari src/app/admin/orang-tua/[id]/page.tsx dan
// `updateParent` di src/app/admin/orang-tua/actions.ts.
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
import { currentClassNames } from "#lib/server/queries/academic.js";
import { parents, users } from "#lib/server/schema.js";
import { parentUpdateSchema } from "#lib/validation/master-data.js";
import { childClassLabel, readParentForm, usernameTaken } from "../parent.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findParent = (id: number) =>
  db.query.parents.findFirst({
    where: { id },
    columns: { id: true, userId: true, name: true },
    with: { user: { columns: { id: true, username: true } } },
  });

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const parent = found(
    await db.query.parents.findFirst({
      where: { id: requireId(params.id) },
      columns: { name: true },
      with: {
        user: { columns: { username: true, isActive: true } },
        students: { columns: { id: true, name: true, nis: true, status: true }, orderBy: { name: "asc" } },
      },
    }),
  );
  const classOf = await currentClassNames(parent.students.map((s) => s.id));
  return {
    parent: {
      name: parent.name,
      user: parent.user,
      children: parent.students.map((s) => ({ id: s.id, name: s.name, nis: s.nis, classLabel: childClassLabel(s, classOf) })),
    },
  };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const parentId = requireId(params.id);
    const existing = await findParent(parentId);
    if (!existing) return fail(404, { message: "Data orang tua tidak ditemukan." } satisfies FormState);

    const formData = await request.formData();
    const parsed = parentUpdateSchema.safeParse(readParentForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    if (await usernameTaken(data.username, existing.userId)) {
      return fail(400, fieldError("username", "Username sudah dipakai.", formData));
    }

    const passwordHash = data.password ? await hashPassword(data.password) : undefined;
    await db.transaction(async (tx) => {
      await tx.update(parents).set({ name: data.name }).where(eq(parents.id, parentId));
      await tx
        .update(users)
        .set({ username: data.username, ...(passwordHash && { passwordHash }) })
        .where(eq(users.id, existing.userId));
    });

    await logAudit({
      userId: admin.id,
      action: "PARENT_UPDATE",
      entity: "parents",
      entityId: parentId,
      detail: {
        before: { name: existing.name, username: existing.user.username },
        after: { name: data.name, username: data.username },
        passwordReset: !!passwordHash,
      },
    });
    setFlash(`Data ${data.name} disimpan.${passwordHash ? " Password diganti." : ""}`);
    redirect(303, "/admin/orang-tua");
  },

  setActive: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const parent = await findParent(requireId(params.id));
    if (!parent) return fail(404, { message: "Data orang tua tidak ditemukan." } satisfies FormState);
    return setUserActive(admin, parent.userId, await request.formData());
  },
};
