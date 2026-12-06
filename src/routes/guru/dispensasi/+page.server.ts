// MD-06: wali kelas membuat dispensasi untuk siswa kelas walinya (D-01 revisi 6 Desember 2026), dari
// src/app/guru/dispensasi/page.tsx. Wali kelas juga melihat semua dispensasi siswa kelasnya, termasuk buatan
// Admin TU, beserta pembuatnya (PU-15). Guru yang bukan wali kelas hanya mendapat penjelasan, dan masih bisa
// membatalkan dispensasi yang pernah ia buat sebelum aturan ini berlaku.
import { classLabel } from "#lib/attendance/source.js";
import { requireRole } from "#lib/server/auth.js";
import {
  NOT_HOMEROOM_MESSAGE,
  cancelDispensation,
  createDispensation,
  getDispensationPageData,
} from "#lib/server/dispensation.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const { user, homeroomClasses } = await requireTeacher(locals);
  const data = await getDispensationPageData(url.searchParams.get("kelas"), { createdBy: user.id, homeroomClasses });
  return {
    ...data,
    homeroomLabel: homeroomClasses.length ? classLabel(homeroomClasses) : undefined,
    notHomeroomMessage: homeroomClasses.length ? undefined : NOT_HOMEROOM_MESSAGE,
    currentUserId: user.id,
  };
};

export const actions: Actions = {
  create: async ({ locals, request }) => {
    const { user, homeroomClasses } = await requireTeacher(locals);
    return createDispensation(user, await request.formData(), homeroomClasses);
  },
  cancel: async ({ locals, request }) => cancelDispensation(requireRole(locals, "TEACHER"), await request.formData()),
};
