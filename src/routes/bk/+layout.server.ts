import { requireRole } from "#lib/server/auth.js";
import { getSemesterContext } from "#lib/server/semester-context.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals }) => {
  const user = requireRole(locals, "COUNSELOR");
  return { user, semesterContext: await getSemesterContext() };
};
