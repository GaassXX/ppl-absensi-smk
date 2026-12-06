// Pintu depan setiap request (MG-07), pengganti src/proxy.ts dan `cache()` di src/lib/dal.ts:
// pengguna dibaca sekali dari cookie sesi, lalu aturan pengalihan halaman diterapkan.
// Setiap `load` dan action tetap memanggil requireRole sendiri (aturan 5 di docs/6-migrasi-sveltekit.md).
import { redirect } from "@sveltejs/kit";
import type { Handle, ServerInit } from "@sveltejs/kit/hooks";
import { pathRedirect } from "#lib/server/access.js";
import { scheduleAttachmentCleanup } from "#lib/server/attachments.js";
import { loadCurrentUser } from "#lib/server/auth.js";
import { SESSION_COOKIE } from "#lib/server/jwt.js";

// Contoh: node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2
const LATIN_FONT = /-latin-wght-normal\.woff2$/;

/** Dijalankan sekali saat server menyala. I4-16: pembersihan lampiran izin setiap hari, tanpa cron. */
export const init: ServerInit = () => {
  scheduleAttachmentCleanup();
};

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.user = await loadCurrentUser(event.cookies.get(SESSION_COOKIE));

  // SvelteKit mengubah redirect ini menjadi bentuk yang benar untuk setiap jenis request, termasuk
  // action dari form `use:enhance`. Jadi berbeda dengan proxy.ts, action tidak perlu dikecualikan.
  // Kodenya 307 untuk GET, sama dengan `NextResponse.redirect()` di proxy.ts (diperiksa tes R-05 lewat
  // unduhan Excel). Kiriman form tetap 303, supaya browser membuka tujuannya dengan GET, bukan mengulang POST.
  const target = pathRedirect(event.url.pathname, event.locals.user);
  if (target) redirect(event.request.method === "GET" || event.request.method === "HEAD" ? 307 : 303, target);

  return resolve(event, {
    // Seperti next/font di aplikasi lama: file font huruf latin ikut dimuat lebih awal, bersama JS dan CSS
    // (bawaan SvelteKit). File untuk huruf lain (latin-ext, vietnamese, dan seterusnya) hanya diunduh jika dipakai.
    // Tanpa ini, teks di dalam <select> tampil 1 piksel lebih rendah di Chrome (dicek lewat screenshot, MG-16).
    preload: (file) => (file.type === "font" ? LATIN_FONT.test(file.filename) : file.type === "js" || file.type === "css"),
  });
};
