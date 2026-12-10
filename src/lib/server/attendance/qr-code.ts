// I4-21: isi QR absensi berganti setiap 30 detik, supaya foto QR yang dikirim lewat WhatsApp tidak bisa dipakai teman
// yang belum datang. Dulu QR berisi token sesi yang sama sepanjang pelajaran (temuan uji coba 10 Desember 2026).
//
// Isi QR: `<id sesi>-<nomor periode 30 detik>-<tanda>`. Tanda dibuat dari token rahasia sesi (kolom `qr_token`,
// tidak pernah dikirim ke browser), jadi hanya server yang bisa membuatnya. Tanpa database dan tanpa SvelteKit,
// supaya bisa diuji unit test dan dipakai tes E2E.
import { createHmac, timingSafeEqual } from "node:crypto";

/** QR berganti setiap 30 detik. */
export const QR_PERIOD_MS = 30_000;
/** QR sebelumnya masih diterima 10 detik setelah berganti, untuk menutupi jeda memindai dan mengambil lokasi. */
export const QR_GRACE_MS = 10_000;
/** Lama tombol "Ya, absen selesai" berlaku setelah QR dipindai. */
export const CHECKOUT_CONFIRM_MS = 2 * 60_000;

type QrSession = { id: number; qrToken: string };
type ParsedCode = { sessionId: number; period: number; signature: string };

const CODE = /^(\d{1,10})-(\d{1,12})-([A-Za-z0-9_-]{22})$/;

const periodOf = (now: Date) => Math.floor(now.getTime() / QR_PERIOD_MS);

/** Tanda 22 huruf (132 bit) untuk satu keperluan, misalnya QR periode tertentu. */
function sign(secret: string, purpose: string) {
  return createHmac("sha256", secret).update(purpose).digest("base64url").slice(0, 22);
}

function sameSignature(a: string, b: string) {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

const qrPurpose = (period: number) => `qr:${period}`;
const checkoutPurpose = (studentId: number, period: number) => `checkout:${studentId}:${period}`;

/** Membaca isi QR (atau tiket absen selesai). `null` jika bentuknya bukan isi QR absensi. */
export function parseQrCode(code: string): ParsedCode | null {
  const m = CODE.exec(code);
  return m ? { sessionId: Number(m[1]), period: Number(m[2]), signature: m[3] } : null;
}

/** Isi QR yang ditampilkan sekarang, dan sisa waktu (milidetik) sampai QR berganti. */
export function currentQrCode(session: QrSession, now = new Date()) {
  const period = periodOf(now);
  return {
    code: `${session.id}-${period}-${sign(session.qrToken, qrPurpose(period))}`,
    msLeft: (period + 1) * QR_PERIOD_MS - now.getTime(),
  };
}

/** `invalid`: bukan QR sesi ini (atau dipalsukan). `expired`: QR lama yang sudah berganti. */
export type QrCheck = "ok" | "invalid" | "expired";

/** Memeriksa isi QR yang dipindai siswa. */
export function checkQrCode(code: ParsedCode, session: QrSession, now = new Date()): QrCheck {
  if (code.sessionId !== session.id || !sameSignature(code.signature, sign(session.qrToken, qrPurpose(code.period)))) {
    return "invalid";
  }
  return now.getTime() <= (code.period + 1) * QR_PERIOD_MS + QR_GRACE_MS ? "ok" : "expired";
}

/**
 * Tiket untuk tombol "Ya, absen selesai". Dibuat server saat siswa memindai QR yang masih berlaku, hanya untuk siswa
 * itu, supaya siswa yang lama menekan tombolnya tidak ditolak karena QR sudah berganti.
 */
export function checkoutConfirmCode(session: QrSession, studentId: number, now = new Date()) {
  const period = periodOf(now);
  return `${session.id}-${period}-${sign(session.qrToken, checkoutPurpose(studentId, period))}`;
}

export function checkCheckoutConfirm(code: ParsedCode, session: QrSession, studentId: number, now = new Date()): QrCheck {
  const expected = sign(session.qrToken, checkoutPurpose(studentId, code.period));
  if (code.sessionId !== session.id || !sameSignature(code.signature, expected)) return "invalid";
  return now.getTime() <= code.period * QR_PERIOD_MS + CHECKOUT_CONFIRM_MS ? "ok" : "expired";
}
