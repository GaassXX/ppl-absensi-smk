// MD-06: guru (misalnya pembina lomba) membuat dispensasi untuk siswa kelas mana pun (D-01, MG-14), dari
// src/app/guru/dispensasi/page.tsx. Wali kelas juga melihat semua dispensasi siswa kelasnya beserta pembuatnya
// (PU-15).
import { classLabel } from "#lib/attendance/source.js";
import { requireRole } from "#lib/server/auth.js";
import { cancelDispensation, createDispensation, getDispensationPageData } from "#lib/server/dispensation.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const { user, homeroomClasses } = await requireTeacher(locals);
  const data = await getDispensationPageData(url.searchParams.get("kelas"), { createdBy: user.id, homeroomClasses });
  return {
    ...data,
    homeroomLabel: homeroomClasses.length ? classLabel(homeroomClasses) : undefined,
    currentUserId: user.id,
  };
};

export const actions: Actions = {
  create: async ({ locals, request }) => createDispensation(requireRole(locals, "TEACHER"), await request.formData()),
  cancel: async ({ locals, request }) => cancelDispensation(requireRole(locals, "TEACHER"), await request.formData()),
};
