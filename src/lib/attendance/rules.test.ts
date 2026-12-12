import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  attendancePhase,
  attendanceStatus,
  buildAttendanceUrl,
  canRecordManual,
  checkoutWindow,
  extractToken,
  holidayFor,
  isSessionOpen,
  lateBase,
  onTimeDeadline,
  planSessionOpen,
  sessionWindow,
} from "./rules";

describe("attendanceStatus (FR-08, batas 5 menit)", () => {
  const opened = new Date("2026-11-02T00:00:00Z");
  const after = (sec: number) => new Date(opened.getTime() + sec * 1000);

  test("tepat saat dibuka: Hadir", () => assert.equal(attendanceStatus(opened, opened, 5), "HADIR"));
  test("4 menit 59 detik: Hadir", () => assert.equal(attendanceStatus(opened, after(299), 5), "HADIR"));
  test("tepat 5 menit: Hadir", () => assert.equal(attendanceStatus(opened, after(300), 5), "HADIR"));
  test("5 menit 1 detik: Terlambat", () => assert.equal(attendanceStatus(opened, after(301), 5), "TERLAMBAT"));
  test("batas bisa diatur", () => assert.equal(attendanceStatus(opened, after(301), 10), "HADIR"));
});

describe("onTimeDeadline (PU-04: jam batas tepat waktu yang ditampilkan)", () => {
  const opened = new Date("2026-11-02T14:00:12Z"); // 21:00:12 WIB

  test("5 menit setelah sesi dibuka, detiknya ikut", () =>
    assert.deepEqual(onTimeDeadline(opened, 5), new Date("2026-11-02T14:05:12Z")));
  test("absen tepat pada batas masih Hadir", () => assert.equal(attendanceStatus(opened, onTimeDeadline(opened, 5), 5), "HADIR"));
  test("absen 1 detik setelah batas Terlambat", () =>
    assert.equal(attendanceStatus(opened, new Date(onTimeDeadline(opened, 5).getTime() + 1000), 5), "TERLAMBAT"));
});

describe("lateBase (D-24: batas terlambat dari jam mulai pelajaran)", () => {
  const start = new Date("2026-11-02T00:00:00Z"); // 07:00 WIB
  const at = (min: number) => new Date(start.getTime() + min * 60_000);

  test("sesi dibuka 15 menit lebih awal: patokan tetap jam mulai", () => assert.deepEqual(lateBase(start, at(-15)), start));
  test("siswa yang absen sebelum pelajaran dimulai tidak terlambat", () =>
    assert.equal(attendanceStatus(lateBase(start, at(-15)), at(-5), 5), "HADIR"));
  test("siswa yang absen 5 menit 1 detik setelah jam mulai terlambat", () =>
    assert.equal(attendanceStatus(lateBase(start, at(-15)), new Date(at(5).getTime() + 1000), 5), "TERLAMBAT"));
  test("sesi baru dibuka 20 menit setelah mulai: patokan jam sesi dibuka", () =>
    assert.deepEqual(lateBase(start, at(20)), at(20)));
  test("guru terlambat membuka sesi tidak membuat siswa terlambat", () =>
    assert.equal(attendanceStatus(lateBase(start, at(20)), at(24), 5), "HADIR"));
});

describe("sessionWindow (FR-03)", () => {
  // Senin 07:00-08:30
  const schedule = { day: 1, startMinutes: 420, endMinutes: 510 };

  test("hari berbeda ditolak", () => {
    assert.deepEqual(sessionWindow(schedule, { weekday: 2, minutes: 430 }, 15), { ok: false, reason: "WRONG_DAY" });
  });
  test("lebih dari 15 menit sebelum mulai ditolak", () => {
    assert.deepEqual(sessionWindow(schedule, { weekday: 1, minutes: 404 }, 15), {
      ok: false,
      reason: "TOO_EARLY",
      opensAtMinutes: 405,
    });
  });
  test("15 menit sebelum mulai boleh", () => {
    assert.equal(sessionWindow(schedule, { weekday: 1, minutes: 405 }, 15).ok, true);
  });
  test("di tengah pelajaran boleh", () => {
    assert.equal(sessionWindow(schedule, { weekday: 1, minutes: 480 }, 15).ok, true);
  });
  test("tepat saat jam selesai ditolak", () => {
    assert.deepEqual(sessionWindow(schedule, { weekday: 1, minutes: 510 }, 15), { ok: false, reason: "ENDED" });
  });
});

describe("token QR", () => {
  const token = "12-59000000-abcDEF123_-abcDEF123_-";

  test("URL QR berisi token", () => {
    assert.equal(buildAttendanceUrl("https://absen.sekolah.id/", token), `https://absen.sekolah.id/siswa/absen?t=${token}`);
  });
  test("token diambil dari URL", () => {
    assert.equal(extractToken(buildAttendanceUrl("http://localhost:3000", token)), token);
  });
  test("token mentah diterima", () => assert.equal(extractToken(`  ${token} `), token));
  test("teks lain ditolak", () => {
    assert.equal(extractToken("https://contoh.com/?x=1"), null);
    assert.equal(extractToken("halo"), null);
    assert.equal(extractToken("abc<script>"), null);
  });
  test("QR versi lama (token sesi tetap) ditolak sebelum mengambil lokasi", () => {
    assert.equal(extractToken("abcDEF123_-abcDEF123_-abcDEF123_-abcDEF123"), null);
    assert.equal(extractToken(buildAttendanceUrl("http://localhost:3000", "A".repeat(43))), null);
  });
});

describe("checkoutWindow (absen selesai setelah 2/3 pelajaran)", () => {
  test("pelajaran 45 menit: dibuka menit ke-30", () => {
    const w = checkoutWindow({ start: new Date("2026-11-02T00:00:00Z"), end: new Date("2026-11-02T00:45:00Z") }, 66.67, 10);
    assert.equal(w.opensAt.toISOString(), "2026-11-02T00:30:00.000Z");
  });
  const at = (hhmm: string) => new Date(`2026-11-02T${hhmm}:00Z`);

  test("pelajaran 30 menit: dibuka menit ke-20, ditutup 10 menit setelah selesai", () => {
    const w = checkoutWindow({ start: at("00:00"), end: at("00:30") }, 66.67, 10);
    assert.equal(w.opensAt.toISOString(), at("00:20").toISOString());
    assert.equal(w.closesAt.toISOString(), at("00:40").toISOString());
  });
  test("pelajaran 90 menit: dibuka menit ke-60", () => {
    const w = checkoutWindow({ start: at("00:00"), end: at("01:30") }, 66.67, 10);
    assert.equal(w.opensAt.toISOString(), at("01:00").toISOString());
  });
  test("persentase bisa diatur", () => {
    const w = checkoutWindow({ start: at("00:00"), end: at("01:00") }, 50, 0);
    assert.equal(w.opensAt.toISOString(), at("00:30").toISOString());
    assert.equal(w.closesAt.toISOString(), at("01:00").toISOString());
  });
});

describe("attendancePhase", () => {
  const at = (hhmm: string) => new Date(`2026-11-02T${hhmm}:00Z`);
  const lesson = { start: at("00:00"), end: at("01:30") };
  const window = { opensAt: at("01:00"), closesAt: at("01:40") };

  test("belum absen, pelajaran berjalan: boleh absen masuk", () => {
    assert.equal(attendancePhase(at("00:10"), lesson, window, false), "CHECK_IN");
  });
  test("belum absen, pelajaran sudah selesai: absen masuk ditutup", () => {
    assert.equal(attendancePhase(at("01:30"), lesson, window, false), "CLOSED");
  });
  test("sudah absen masuk, belum 2/3 pelajaran: tunggu", () => {
    assert.equal(attendancePhase(at("00:59"), lesson, window, true), "WAIT_CHECKOUT");
  });
  test("sudah absen masuk, jendela dibuka: boleh absen selesai", () => {
    assert.equal(attendancePhase(at("01:00"), lesson, window, true), "CHECKOUT");
    assert.equal(attendancePhase(at("01:40"), lesson, window, true), "CHECKOUT");
  });
  test("lewat waktu tambahan: ditutup", () => {
    assert.equal(attendancePhase(at("01:41"), lesson, window, true), "CLOSED");
  });
});

describe("canRecordManual (MD-01, hanya hari yang sama)", () => {
  test("hari yang sama boleh", () => assert.equal(canRecordManual("2026-11-30", "2026-11-30"), true));
  test("hari berikutnya ditolak", () => assert.equal(canRecordManual("2026-11-29", "2026-11-30"), false));
});

describe("holidayFor (MD-07)", () => {
  // Kelas sebagai relasi (iterasi 4): XI RPL 1 = 11, XII RPL 1 = 12, X TKJ 1 = 10.
  const cls = (...ids: number[]) => ids.map((id) => ({ class: { id } }));
  const events = [
    { id: 1, type: "KEGIATAN", classes: cls() },
    { id: 2, type: "LIBUR", classes: cls(12) },
  ];
  test("kegiatan bukan libur", () => assert.equal(holidayFor(events, 11), undefined));
  test("libur hanya untuk kelas yang terdampak", () => {
    assert.equal(holidayFor(events, 12)?.id, 2);
    assert.equal(holidayFor(events, 11), undefined);
  });
  test("libur untuk semua kelas", () => {
    assert.equal(holidayFor([{ id: 3, type: "LIBUR", classes: cls() }], 10)?.id, 3);
  });
});

describe("pembukaan sesi ganda (I4-09, rencana bagian 5.3)", () => {
  const now = new Date("2026-11-02T01:00:00Z");
  const later = new Date("2026-11-02T02:00:00Z");
  const earlier = new Date("2026-11-02T00:30:00Z");

  test("belum ada sesi untuk jadwal dan tanggal itu: buat baru", () => {
    assert.deepEqual(planSessionOpen(null, now), { kind: "create" });
  });
  test("sesi hari itu sudah dibuka dan masih berjalan: pakai sesi yang sama tanpa membuka ulang", () => {
    assert.deepEqual(planSessionOpen({ id: 7, status: "ACTIVE", expiresAt: later }, now), {
      kind: "reuse",
      sessionId: 7,
      reopen: false,
    });
  });
  test("sesi hari itu sudah ditutup guru: sesi yang sama dibuka kembali, bukan sesi kedua", () => {
    assert.deepEqual(planSessionOpen({ id: 7, status: "CLOSED", expiresAt: later }, now), {
      kind: "reuse",
      sessionId: 7,
      reopen: true,
    });
  });
  test("sesi aktif tetapi sudah lewat jam selesai: dibuka kembali", () => {
    assert.equal(isSessionOpen({ status: "ACTIVE", expiresAt: earlier }, now), false);
    assert.deepEqual(planSessionOpen({ id: 7, status: "ACTIVE", expiresAt: earlier }, now), {
      kind: "reuse",
      sessionId: 7,
      reopen: true,
    });
  });
});
