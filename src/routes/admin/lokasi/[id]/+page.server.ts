// S1-07: ubah dan hapus lokasi sekolah (MG-10), dari src/app/admin/lokasi/[id]/page.tsx dan actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { eq, ne } from "drizzle-orm";
import { invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { schoolLocations } from "#lib/server/schema.js";
import { locationSchema } from "#lib/validation/master-data.js";
import { readLocationForm, savedMessage, toCoordinate } from "../location.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findLocation = (id: number) => db.query.schoolLocations.findFirst({ where: { id } });

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  return { location: found(await findLocation(requireId(params.id))) };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const locationId = requireId(params.id);
    const existing = await findLocation(locationId);
    if (!existing) return fail(404, { message: "Lokasi tidak ditemukan." } satisfies FormState);
    const formData = await request.formData();
    const parsed = locationSchema.safeParse(readLocationForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const data = parsed.data;

    const replaced = await db.transaction(async (tx) => {
      const previous = data.isActive
        ? await tx.query.schoolLocations.findFirst({ where: { isActive: true, id: { ne: locationId } }, columns: { name: true } })
        : null;
      if (data.isActive) await tx.update(schoolLocations).set({ isActive: false }).where(ne(schoolLocations.id, locationId));
      await tx
        .update(schoolLocations)
        .set({
          name: data.name,
          latitude: toCoordinate(data.latitude),
          longitude: toCoordinate(data.longitude),
          radiusM: data.radiusM,
          isActive: data.isActive,
        })
        .where(eq(schoolLocations.id, locationId));
      return previous?.name ?? null;
    });

    await logAudit({
      userId: admin.id,
      action: "LOCATION_UPDATE",
      entity: "school_locations",
      entityId: locationId,
      detail: {
        before: {
          name: existing.name,
          latitude: String(existing.latitude),
          longitude: String(existing.longitude),
          radiusM: existing.radiusM,
          isActive: existing.isActive,
        },
        after: data,
      },
    });
    setFlash(savedMessage(data, "disimpan", replaced));
    redirect(303, "/admin/lokasi");
  },

  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const locationId = requireId(params.id);
    const existing = await findLocation(locationId);
    if (!existing) return fail(404, { message: "Lokasi tidak ditemukan." } satisfies FormState);
    if (existing.isActive) {
      return fail(400, { message: "Lokasi aktif tidak bisa dihapus. Aktifkan lokasi lain lebih dulu." } satisfies FormState);
    }

    await db.delete(schoolLocations).where(eq(schoolLocations.id, locationId));
    await logAudit({
      userId: admin.id,
      action: "LOCATION_DELETE",
      entity: "school_locations",
      entityId: locationId,
      detail: { name: existing.name, latitude: String(existing.latitude), longitude: String(existing.longitude) },
    });
    setFlash(`Lokasi ${existing.name} dihapus.`);
    redirect(303, "/admin/lokasi");
  },
};
