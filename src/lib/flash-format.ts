// Format cookie pesan sukses (src/lib/flash.ts). Dipakai di server dan browser.

/** Nama cookie pesan sukses. */
export const FLASH_COOKIE = "flash";

export type Flash = { id: string; message: string };

/** "<id>~<pesan>": id unik agar pesan yang sama tidak dianggap sudah tampil. */
export function formatFlash(message: string, id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`) {
  return `${id}~${message}`;
}

export function parseFlash(raw: string | undefined | null): Flash | null {
  if (!raw) return null;
  const sep = raw.indexOf("~");
  if (sep <= 0) return null;
  const message = raw.slice(sep + 1);
  return message ? { id: raw.slice(0, sep), message } : null;
}
