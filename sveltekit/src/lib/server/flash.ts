// Pesan sukses yang tampil sekali di halaman tujuan setelah redirect (prinsip UI/UX 6), dari src/lib/flash.ts.
// Isinya hanya teks dari server, bukan dari URL, sehingga tidak bisa disisipkan lewat tautan.
//
// Alurnya: action memanggil setFlash() lalu redirect(). Setelah action, SvelteKit memuat ulang semua `load`,
// termasuk src/routes/+layout.server.ts yang membaca pesannya dengan readFlash() lalu menghapus cookie-nya.
// Pakai hanya untuk action yang diakhiri redirect(); action yang tetap di halaman yang sama menampilkan
// pesannya lewat hasil action (FormState).
import type { Cookies } from "@sveltejs/kit";
import { dev } from "$app/env";
import { getRequestEvent } from "$app/server";
import { FLASH_COOKIE, formatFlash, parseFlash } from "#lib/flash-format.js";

/** Simpan pesan sukses untuk halaman berikutnya. Panggil sebelum `redirect()`. */
export function setFlash(message: string) {
  getRequestEvent().cookies.set(FLASH_COOKIE, formatFlash(message), {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
    httpOnly: true,
    secure: !dev,
  });
}

/** Pesan yang menunggu ditampilkan, atau `null`. Cookie-nya langsung dihapus supaya tampil sekali saja. */
export function readFlash(cookies: Cookies) {
  const flash = parseFlash(cookies.get(FLASH_COOKIE));
  if (flash) cookies.delete(FLASH_COOKIE, { path: "/" });
  return flash;
}
