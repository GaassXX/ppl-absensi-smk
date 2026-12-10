import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHECKOUT_CONFIRM_MS,
  QR_GRACE_MS,
  QR_PERIOD_MS,
  checkCheckoutConfirm,
  checkQrCode,
  checkoutConfirmCode,
  currentQrCode,
  parseQrCode,
} from "./qr-code";

const session = { id: 12, qrToken: "rahasia-sesi-12-yang-panjang-dan-acak-sekali" };
/** Awal sebuah periode 30 detik. */
const start = new Date(Math.ceil(Date.UTC(2026, 11, 10, 1, 0, 0) / QR_PERIOD_MS) * QR_PERIOD_MS);
const at = (ms: number) => new Date(start.getTime() + ms);
const parse = (code: string) => {
  const parsed = parseQrCode(code);
  assert.ok(parsed, `bukan isi QR: ${code}`);
  return parsed;
};

test("isi QR berganti setiap 30 detik dan tetap lolos pola token di halaman absen", () => {
  const first = currentQrCode(session, at(0));
  assert.equal(first.msLeft, QR_PERIOD_MS);
  assert.equal(currentQrCode(session, at(QR_PERIOD_MS - 1)).code, first.code);
  assert.notEqual(currentQrCode(session, at(QR_PERIOD_MS)).code, first.code);
  assert.equal(currentQrCode(session, at(12_000)).msLeft, 18_000);
  assert.match(first.code, /^[A-Za-z0-9_-]{20,100}$/); // extractToken di #lib/attendance/rules.ts
});

test("QR berlaku selama tampil, ditambah 10 detik setelah berganti", () => {
  const code = parse(currentQrCode(session, at(0)).code);
  assert.equal(checkQrCode(code, session, at(0)), "ok");
  assert.equal(checkQrCode(code, session, at(QR_PERIOD_MS + QR_GRACE_MS)), "ok");
  assert.equal(checkQrCode(code, session, at(QR_PERIOD_MS + QR_GRACE_MS + 1)), "expired");
  assert.equal(checkQrCode(code, session, at(60 * 60_000)), "expired");
});

test("QR palsu, QR sesi lain, atau token mentah ditolak", () => {
  const { code } = currentQrCode(session, at(0));
  const parsed = parse(code);
  assert.equal(checkQrCode({ ...parsed, period: parsed.period + 1 }, session, at(0)), "invalid"); // periode diubah
  assert.equal(checkQrCode({ ...parsed, signature: "A".repeat(22) }, session, at(0)), "invalid");
  assert.equal(checkQrCode(parsed, { id: 12, qrToken: "token-sesi-lain" }, at(0)), "invalid");
  assert.equal(checkQrCode(parse(currentQrCode({ ...session, id: 13 }, at(0)).code), session, at(0)), "invalid");
  assert.equal(parseQrCode(session.qrToken), null);
  assert.equal(parseQrCode(`${code}x`), null);
  assert.equal(parseQrCode(""), null);
});

test("tiket absen selesai hanya untuk siswa yang memindai, berlaku 2 menit", () => {
  const ticket = parse(checkoutConfirmCode(session, 5, at(0)));
  assert.equal(checkCheckoutConfirm(ticket, session, 5, at(CHECKOUT_CONFIRM_MS)), "ok");
  assert.equal(checkCheckoutConfirm(ticket, session, 5, at(CHECKOUT_CONFIRM_MS + 1)), "expired");
  assert.equal(checkCheckoutConfirm(ticket, session, 6, at(0)), "invalid"); // siswa lain
  // Isi QR biasa tidak bisa dipakai sebagai tiket, dan sebaliknya.
  assert.equal(checkCheckoutConfirm(parse(currentQrCode(session, at(0)).code), session, 5, at(0)), "invalid");
  assert.equal(checkQrCode(ticket, session, at(0)), "invalid");
});
