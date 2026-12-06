// MD-06: Admin TU membuat dan meninjau semua dispensasi (MG-14), dari src/app/admin/dispensasi/page.tsx.
import { requireRole } from "#lib/server/auth.js";
import { cancelDispensation, createDispensation, getDispensationPageData } from "#lib/server/dispensation.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const admin = requireRole(locals, "ADMIN");
  const data = await getDispensationPageData(url.searchParams.get("kelas"));
  return { ...data, currentUserId: admin.id };
};

export const actions: Actions = {
  create: async ({ locals, request }) => createDispensation(requireRole(locals, "ADMIN"), await request.formData()),
  cancel: async ({ locals, request }) => cancelDispensation(requireRole(locals, "ADMIN"), await request.formData()),
};
