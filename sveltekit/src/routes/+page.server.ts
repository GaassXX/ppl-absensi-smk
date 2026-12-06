import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

// hooks.server.ts sudah mengarahkan "/" ke halaman sesuai peran. Ini hanya cadangan.
export const load: PageServerLoad = () => redirect(303, "/login");
