import type { NavFeature } from "#lib/components/layout/nav-config.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals }) => {
  const { user, homeroomClasses } = await requireTeacher(locals);
  // Menu "Kelas Saya" dan "Izin" hanya untuk guru yang menjadi wali kelas (MD-04, MD-05).
  const features: NavFeature[] = homeroomClasses.length ? ["homeroom"] : [];
  return { user, features };
};
