// D-27: Admin TU mencatat siswa yang sedang PKL (permintaan 13 Desember 2026).
import { requireRole } from "#lib/server/auth.js";
import { cancelInternship, changeInternshipEnd, createInternship, getInternshipPageData } from "#lib/server/internship.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  return getInternshipPageData(url.searchParams.get("kelas"));
};

export const actions: Actions = {
  create: async ({ locals, request }) => createInternship(requireRole(locals, "ADMIN"), await request.formData()),
  end: async ({ locals, request }) => changeInternshipEnd(requireRole(locals, "ADMIN"), await request.formData()),
  cancel: async ({ locals, request }) => cancelInternship(requireRole(locals, "ADMIN"), await request.formData()),
};
