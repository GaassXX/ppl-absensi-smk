// FR-05 sampai FR-10: halaman absen siswa (MG-13), dari src/app/siswa/absen/page.tsx dan actions.ts.
// Token dari link QR (`?t=`) dibaca di sini; pemindaian kamera dan GPS berjalan di browser (attendance-flow.svelte).
import { config } from "#lib/server/config.js";
import { requireRole } from "#lib/server/auth.js";
import { submitAttendance } from "./attendance.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals, url }) => {
  requireRole(locals, "STUDENT");
  return { token: url.searchParams.get("t"), maxGpsAccuracyM: config.maxGpsAccuracyM };
};

export const actions: Actions = {
  /** Dipanggil attendance-flow.svelte lewat `fetch`. Hasilnya selalu `success` berisi AttendanceResult. */
  kirim: async ({ locals, request }) => submitAttendance(requireRole(locals, "STUDENT"), await request.formData()),
};
