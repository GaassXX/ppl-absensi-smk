// S1-07: tambah lokasi sekolah (MG-10), dari `createLocation` di src/app/admin/lokasi/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { invalidForm } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { schoolLocations } from "#lib/server/schema.js";
import { locationSchema } from "#lib/validation/master-data.js";
import { readLocationForm, savedMessage, toCoordinate } from "../location.server.js";
import type { Actions } from "./$types";

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const parsed = locationSchema.safeParse(readLocationForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    // Hanya satu lokasi aktif: lokasi lain dinonaktifkan dalam transaksi yang sama. Jika insert gagal,
    // penonaktifan ikut dibatalkan, jadi sekolah tidak pernah tertinggal tanpa lokasi aktif.
    const { location, replaced } = await db.transaction(async (tx) => {
      const previous = data.isActive
        ? await tx.query.schoolLocations.findFirst({ where: { isActive: true }, columns: { name: true } })
        : null;
      if (data.isActive) await tx.update(schoolLocations).set({ isActive: false });
      const [location] = await tx
        .insert(schoolLocations)
        .values({
          name: data.name,
          latitude: toCoordinate(data.latitude),
          longitude: toCoordinate(data.longitude),
          radiusM: data.radiusM,
          isActive: data.isActive,
        })
        .returning({ id: schoolLocations.id });
      return { location, replaced: previous?.name ?? null };
    });

    await logAudit({
      userId: admin.id,
      action: "LOCATION_CREATE",
      entity: "school_locations",
      entityId: location.id,
      detail: data,
    });
    setFlash(savedMessage(data, "ditambahkan", replaced));
    redirect(303, "/admin/lokasi");
  },
};
