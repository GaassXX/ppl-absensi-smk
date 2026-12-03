// Pesan sukses yang tampil sekali di halaman tujuan setelah redirect (prinsip UI/UX 6, rencana iterasi 4).
// Isinya hanya teks dari server, bukan dari URL, sehingga tidak bisa disisipkan lewat tautan.
//
// Alurnya: Server Action memanggil setFlash() lalu redirect(). Next.js merender ulang seluruh halaman
// tujuan (termasuk layout) dengan cookie baru, jadi <Flash /> di layout membaca pesannya di server.
// Browser lalu menghapus cookie-nya (src/components/flash-message.tsx). Pakai hanya untuk aksi yang
// diakhiri redirect(); aksi yang tetap di halaman yang sama menampilkan pesannya lewat FormState.
import "server-only";
import { cookies } from "next/headers";
import { FLASH_COOKIE, formatFlash, parseFlash } from "./flash-format";

/** Simpan pesan sukses untuk halaman berikutnya. Panggil sebelum `redirect()`. */
export async function setFlash(message: string) {
  (await cookies()).set(FLASH_COOKIE, formatFlash(message), { path: "/", maxAge: 60, sameSite: "lax" });
}

/** Pesan yang menunggu ditampilkan, atau `null`. */
export async function readFlash() {
  return parseFlash((await cookies()).get(FLASH_COOKIE)?.value);
}
