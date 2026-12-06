// Waktu sekolah sekarang, dari `schoolNow` di src/lib/attendance/server.ts. Sisa isi file itu dipindah
// bersama modul absensi (MG-13).
import { config } from "#lib/server/config.js";
import { zonedParts } from "#lib/time.js";

export function schoolNow() {
  const now = new Date();
  return { now, ...zonedParts(now, config.timezone) };
}
