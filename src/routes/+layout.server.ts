import { readFlash } from "#lib/server/flash.js";
import type { LayoutServerLoad } from "./$types";

// Pesan sukses dari setFlash() untuk halaman tujuan redirect. Ditampilkan oleh flash-message.svelte.
export const load: LayoutServerLoad = ({ cookies }) => ({ flash: readFlash(cookies) });
