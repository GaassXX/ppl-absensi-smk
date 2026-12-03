// Membaca pesan sukses dari cookie di server (src/lib/flash.ts) lalu menampilkannya di browser.
import { readFlash } from "@/lib/flash";
import { FlashMessage } from "./flash-message";

export async function Flash() {
  return <FlashMessage flash={await readFlash()} />;
}
