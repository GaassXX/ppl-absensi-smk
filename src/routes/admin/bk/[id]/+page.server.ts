// MD-08: ubah akun Guru BK dan statusnya (MG-10), dari src/app/admin/bk/[id]/page.tsx dan
// `updateCounselor` di src/app/admin/bk/actions.ts.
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
import { counselors, users } from "#lib/server/schema.js";
import { counselorUpdateSchema } from "#lib/validation/master-data.js";
import { findCounselorConflict, readCounselorForm } from "../counselor.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findCounselor = (id: number) =>
  db.query.counselors.findFirst({
    where: { id },
    columns: { id: true, userId: true, nip: true, name: true },
    with: { user: { columns: { id: true, username: true, isActive: true } } },
  });

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const counselor = found(await findCounselor(requireId(params.id)));
  return { counselor: { nip: counselor.nip, name: counselor.name, user: counselor.user } };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const counselorId = requireId(params.id);
    const existing = await findCounselor(counselorId);
    if (!existing) return fail(404, { message: "Data Guru BK tidak ditemukan." } satisfies FormState);

    const formData = await request.formData();
    const parsed = counselorUpdateSchema.safeParse(readCounselorForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const conflict = await findCounselorConflict(data.nip, data.username, counselorId, existing.userId);
    if (conflict) return fail(400, fieldError(conflict.field, conflict.message, formData));

    const passwordHash = data.password ? await hashPassword(data.password) : undefined;
    await db.transaction(async (tx) => {
      await tx.update(counselors).set({ nip: data.nip, name: data.name }).where(eq(counselors.id, counselorId));
      await tx
        .update(users)
        .set({ username: data.username, ...(passwordHash && { passwordHash }) })
        .where(eq(users.id, existing.userId));
    });

    await logAudit({
      userId: admin.id,
      action: "COUNSELOR_UPDATE",
      entity: "counselors",
      entityId: counselorId,
      detail: {
        before: { nip: existing.nip, name: existing.name, username: existing.user.username },
        after: { nip: data.nip, name: data.name, username: data.username },
        passwordReset: !!passwordHash,
      },
    });
    setFlash(`Data ${data.name} disimpan.${passwordHash ? " Password diganti." : ""}`);
    redirect(303, "/admin/bk");
  },

  setActive: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const counselor = await findCounselor(requireId(params.id));
    if (!counselor) return fail(404, { message: "Data Guru BK tidak ditemukan." } satisfies FormState);
    return setUserActive(admin, counselor.userId, await request.formData());
  },
};
