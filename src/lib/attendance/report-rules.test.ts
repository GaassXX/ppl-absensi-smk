import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  addToCounts,
  emptyCounts,
  finalize,
  isCheckoutMissing,
  leaveFor,
  needsAttention,
  statusFor,
  sumCounts,
} from "./report-rules";

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("statusFor (MD-02: alpa dihitung saat query)", () => {
  test("ada catatan hadir: status dari catatan, walaupun ada izin", () => {
    assert.equal(statusFor({ status: "TERLAMBAT" }, { type: "IZIN" }, false), "TERLAMBAT");
  });
  test("tanpa catatan, dispensasi disetujui: DISPENSASI (bukan alpa)", () => {
    assert.equal(statusFor(undefined, { type: "DISPENSASI" }, false), "DISPENSASI");
  });
  test("tanpa catatan dan tanpa izin, sesi sudah berakhir: ALPA", () => {
    assert.equal(statusFor(undefined, undefined, false), "ALPA");
  });
  test("tanpa catatan, sesi masih berjalan: BELUM (belum alpa)", () => {
    assert.equal(statusFor(undefined, undefined, true), "BELUM");
  });
});

describe("leaveFor", () => {
  const leaves = [
    { studentId: 1, type: "SAKIT" as const, dateFrom: d("2026-11-02"), dateTo: d("2026-11-03") },
    { studentId: 2, type: "DISPENSASI" as const, dateFrom: d("2026-11-02"), dateTo: d("2026-11-02") },
  ];
  test("tanggal di dalam rentang (inklusif)", () => {
    assert.equal(leaveFor(leaves, 1, "2026-11-03")?.type, "SAKIT");
    assert.equal(leaveFor(leaves, 2, "2026-11-02")?.type, "DISPENSASI");
  });
  test("tanggal di luar rentang atau siswa lain", () => {
    assert.equal(leaveFor(leaves, 1, "2026-11-04"), undefined);
    assert.equal(leaveFor(leaves, 2, "2026-11-03"), undefined);
    assert.equal(leaveFor(leaves, 3, "2026-11-02"), undefined);
  });
});

describe("isCheckoutMissing", () => {
  const qr = { status: "HADIR" as const, checkOutAt: null, method: "QR" as const };
  test("hadir lewat QR tanpa absen selesai setelah sesi berakhir", () => assert.equal(isCheckoutMissing(qr, false), true));
  test("sesi masih berjalan: belum dianggap tidak selesai", () => assert.equal(isCheckoutMissing(qr, true), false));
  test("absen manual tidak punya absen selesai, jadi tidak ditandai (MD-01)", () => {
    assert.equal(isCheckoutMissing({ ...qr, method: "MANUAL" }, false), false);
  });
  test("sudah absen selesai", () => assert.equal(isCheckoutMissing({ ...qr, checkOutAt: new Date() }, false), false));
});

describe("persentase kehadiran", () => {
  test("dispensasi dihitung hadir, izin/sakit/alpa tidak", () => {
    const c = emptyCounts();
    addToCounts(c, "HADIR", { status: "HADIR", checkOutAt: new Date(), method: "QR" }, false);
    addToCounts(c, "DISPENSASI", undefined, false);
    addToCounts(c, "SAKIT", undefined, false);
    addToCounts(c, "ALPA", undefined, false);
    finalize(c);
    assert.equal(c.total, 4);
    assert.equal(c.percent, 50);
  });
  test("absen manual masuk hitungan hadir dan kolom manual", () => {
    const c = emptyCounts();
    addToCounts(c, "TERLAMBAT", { status: "TERLAMBAT", checkOutAt: null, method: "MANUAL" }, false);
    finalize(c);
    assert.deepEqual([c.TERLAMBAT, c.manual, c.tidakSelesai, c.percent], [1, 1, 0, 100]);
  });
  test("sesi berjalan (BELUM) tidak dihitung", () => {
    const c = emptyCounts();
    addToCounts(c, "BELUM", undefined, true);
    assert.equal(finalize(c).percent, null);
  });
  test("sumCounts menjumlahkan semua kolom", () => {
    const a = finalize({ ...emptyCounts(), HADIR: 2, ALPA: 1, manual: 1 });
    const b = finalize({ ...emptyCounts(), DISPENSASI: 1, ALPA: 1 });
    const t = sumCounts([a, b]);
    assert.deepEqual([t.HADIR, t.DISPENSASI, t.ALPA, t.manual, t.total, t.percent], [2, 1, 2, 1, 5, 60]);
  });
});

describe("needsAttention (MD-08)", () => {
  const t = { alpaMin: 3, lateMin: 5 };
  test("di bawah batas: tidak perlu perhatian", () => assert.deepEqual(needsAttention({ ALPA: 2, TERLAMBAT: 4 }, t), []));
  test("tepat di batas alpa", () => assert.deepEqual(needsAttention({ ALPA: 3, TERLAMBAT: 0 }, t), ["ALPA"]));
  test("terlambat melewati batas", () => assert.deepEqual(needsAttention({ ALPA: 0, TERLAMBAT: 6 }, t), ["TERLAMBAT"]));
  test("keduanya", () => assert.deepEqual(needsAttention({ ALPA: 4, TERLAMBAT: 5 }, t), ["ALPA", "TERLAMBAT"]));
});
