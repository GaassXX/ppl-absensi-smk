// Helper server untuk fitur absensi (MG-13), dari src/lib/attendance/server.ts. Pemanggil wajib sudah
// memanggil requireRole. Bagian lain file lama sudah ada padanannya:
// - `schoolNow` di #lib/server/school-time.ts;
// - `dateOnly` sama dengan `dbDate` di #lib/academic.ts;
// - `isSessionOpen` di #lib/attendance/rules.ts;
// - `todayRange` dan `getActiveLocation` tidak dipakai di luar file itu, jadi tidak ikut dipindah.
import { checkoutWindow, lateBase, onTimeDeadline } from "#lib/attendance/rules.js";
import { sessionHours, type SessionSource } from "#lib/attendance/source.js";
import { config } from "#lib/server/config.js";
import { zonedParts, zonedToUtc } from "#lib/time.js";
import { db } from "../db.js";
import type { SessionRules } from "../settings.js";

/** Titik dan radius untuk validasi lokasi: lokasi kegiatan jika diisi, selain itu lokasi sekolah aktif. */
export async function getSessionLocation(session: {
  event: { name: string; latitude: number | null; longitude: number | null; radiusM: number | null } | null;
}) {
  const e = session.event;
  if (e && e.latitude != null && e.longitude != null && e.radiusM) {
    return { name: e.name, latitude: e.latitude, longitude: e.longitude, radiusM: e.radiusM };
  }
  const school = await db.query.schoolLocations.findFirst({ where: { isActive: true }, orderBy: { id: "asc" } });
  return school ? { name: school.name, latitude: school.latitude, longitude: school.longitude, radiusM: school.radiusM } : null;
}

/**
 * Alamat aplikasi untuk isi QR. Pakai APP_URL jika diisi, selain itu alamat permintaan ini.
 * Aplikasi lama membaca header `x-forwarded-host`/`host` sendiri. Di sini `url` sudah dihitung adapter-node
 * dari ORIGIN (atau PROTOCOL_HEADER dan HOST_HEADER di belakang proxy), yang juga dipakai pemeriksaan CSRF.
 */
export function getAppOrigin(url: URL) {
  return process.env.APP_URL || url.origin;
}

/**
 * Jam pelajaran (atau jam kegiatan, atau jam masuk dan pulang absen harian), batas tepat waktu, dan jendela absen
 * selesai untuk satu sesi, dihitung pada tanggal sesi. Absen selesai dibuka setelah sekian persen pelajaran dan
 * ditutup sekian menit setelah jam selesai, menurut Pengaturan Admin TU (`getSessionRules`). Absen pulang harian
 * (D-28) dibuka sekian menit sebelum jam pulang, karena persen dari satu hari sekolah terlalu awal. Jendela itu tidak
 * melewati masa berlaku QR sesi (`expiresAt`), yang dihitung saat sesi dibuka.
 */
export function lessonTimes(session: { openedAt: Date; expiresAt?: Date } & SessionSource, rules: SessionRules) {
  const date = zonedParts(session.openedAt, config.timezone).date;
  const hours = sessionHours(session);
  const lesson = {
    start: zonedToUtc(date, hours.start, config.timezone),
    end: zonedToUtc(date, hours.end, config.timezone),
  };
  const window = checkoutWindow(lesson, rules.afterPercent, rules.graceMinutes);
  if (session.dailyClass) window.opensAt = new Date(lesson.end.getTime() - rules.dailyCheckoutMinutes * 60_000);
  const closesAt = session.expiresAt && session.expiresAt < window.closesAt ? session.expiresAt : window.closesAt;
  const lateFrom = lateBase(lesson.start, session.openedAt);
  return {
    ...lesson,
    opensAt: window.opensAt,
    closesAt,
    /** Patokan batas terlambat (D-24). */
    lateFrom,
    onTimeUntil: onTimeDeadline(lateFrom, config.lateAfterMinutes),
  };
}
