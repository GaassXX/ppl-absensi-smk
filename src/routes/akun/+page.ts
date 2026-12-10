import type { PageLoad } from "./$types";

// Load universal menggantikan data dari +page.server.ts, jadi datanya diteruskan di sini.
export const load: PageLoad = ({ data }) => ({ ...data, title: "Profil Saya" });
