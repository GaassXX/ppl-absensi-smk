import { requireRole } from "#lib/server/auth.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = ({ locals }) => ({ user: requireRole(locals, "STUDENT") });
