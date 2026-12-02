// Helper server untuk fitur absensi. Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";
import { zonedDayRange, zonedParts, zonedToUtc } from "@/lib/time";
import { checkoutWindow } from "./rules";
import { sessionHours, type SessionSource } from "./source";

/** Waktu server saat ini dalam zona waktu sekolah (NFR-03: tidak pernah memakai jam perangkat). */
export function schoolNow() {
  const now = new Date();
  return { now, ...zonedParts(now, config.timezone) };
}

export function todayRange() {
  return zonedDayRange(schoolNow().date, config.timezone);
}

export function getActiveLocation() {
  return prisma.schoolLocation.findFirst({ where: { isActive: true }, orderBy: { id: "asc" } });
}

/** Titik dan radius untuk validasi lokasi: lokasi kegiatan jika diisi, selain itu lokasi sekolah aktif. */
export async function getSessionLocation(session: {
  event: { name: string; latitude: unknown; longitude: unknown; radiusM: number | null } | null;
}) {
  const e = session.event;
  if (e && e.latitude != null && e.longitude != null && e.radiusM) {
    return { name: e.name, latitude: Number(e.latitude), longitude: Number(e.longitude), radiusM: e.radiusM };
  }
  const school = await getActiveLocation();
  return school
    ? { name: school.name, latitude: Number(school.latitude), longitude: Number(school.longitude), radiusM: school.radiusM }
    : null;
}

/** Alamat aplikasi untuk isi QR. Pakai APP_URL jika diisi, selain itu dari header permintaan. */
export async function getAppOrigin() {
  if (process.env.APP_URL) return process.env.APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Sesi masih bisa dipakai untuk absen: status aktif dan belum melewati jam selesai. */
export function isSessionOpen(session: { status: string; expiresAt: Date }, now = new Date()) {
  return session.status === "ACTIVE" && session.expiresAt > now;
}

/** "YYYY-MM-DD" -> Date untuk kolom @db.Date (tengah malam UTC). */
export function dateOnly(date: string) {
  return new Date(`${date}T00:00:00Z`);
}


/**
 * Jam pelajaran (atau jam kegiatan) dan jendela absen selesai untuk satu sesi, dihitung pada
 * tanggal sesi. Absen selesai dibuka setelah 2/3 pelajaran (CHECKOUT_AFTER_PERCENT) dan ditutup
 * CHECKOUT_GRACE_MINUTES setelah jam selesai.
 */
export function lessonTimes(session: { openedAt: Date } & SessionSource) {
  const date = zonedParts(session.openedAt, config.timezone).date;
  const hours = sessionHours(session);
  const lesson = {
    start: zonedToUtc(date, hours.start, config.timezone),
    end: zonedToUtc(date, hours.end, config.timezone),
  };
  return { ...lesson, ...checkoutWindow(lesson, config.checkoutAfterPercent, config.checkoutGraceMinutes) };
}
