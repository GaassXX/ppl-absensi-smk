import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { canGraduate, isValidTarget, promotionSummary, proposeRepeat, proposeTarget, type PromotionClass } from "./promotion";

const RPL = 1;
const TKJ = 2;
const cls = (id: number, grade: number, majorId: number, section: number, name: string): PromotionClass => ({
  id,
  name,
  grade,
  majorId,
  section,
});

// Kelas tahun ajaran tujuan.
const X_RPL_1 = cls(11, 10, RPL, 1, "X RPL 1");
const XI_RPL_1 = cls(12, 11, RPL, 1, "XI RPL 1");
const XI_RPL_2 = cls(13, 11, RPL, 2, "XI RPL 2");
const XII_RPL_1 = cls(14, 12, RPL, 1, "XII RPL 1");
const XI_TKJ_1 = cls(15, 11, TKJ, 1, "XI TKJ 1");
const TARGETS = [X_RPL_1, XI_RPL_1, XI_RPL_2, XII_RPL_1, XI_TKJ_1];

describe("kenaikan kelas (I4-06)", () => {
  test("kelas tujuan usulan: tingkat berikutnya, jurusan dan rombel sama", () => {
    assert.deepEqual(proposeTarget(cls(1, 10, RPL, 2, "X RPL 2"), TARGETS), { kind: "class", class: XI_RPL_2 });
    assert.deepEqual(proposeTarget(cls(2, 11, RPL, 1, "XI RPL 1"), TARGETS), { kind: "class", class: XII_RPL_1 });
  });

  test("kelas tujuan belum dibuat dilaporkan, tidak diganti kelas lain diam-diam", () => {
    assert.deepEqual(proposeTarget(cls(3, 10, RPL, 3, "X RPL 3"), TARGETS), { kind: "missing", grade: 11 });
    assert.deepEqual(proposeTarget(cls(4, 11, TKJ, 1, "XI TKJ 1"), TARGETS), { kind: "missing", grade: 12 });
  });

  test("kelas XII lulus, kecuali jurusannya punya kelas XIII", () => {
    const xii = cls(5, 12, RPL, 1, "XII RPL 1");
    assert.deepEqual(proposeTarget(xii, TARGETS), { kind: "graduate" });
    const XIII_RPL_1 = cls(16, 13, RPL, 1, "XIII RPL 1");
    assert.deepEqual(proposeTarget(xii, [...TARGETS, XIII_RPL_1]), { kind: "class", class: XIII_RPL_1 });
    // Kelas XIII tahun tujuan belum dibuat, tetapi tahun asal punya kelas XIII: jangan diusulkan lulus.
    assert.deepEqual(proposeTarget(xii, TARGETS, [cls(6, 13, RPL, 1, "XIII RPL 1")]), { kind: "missing", grade: 13 });
    assert.deepEqual(proposeTarget(cls(7, 13, RPL, 1, "XIII RPL 1"), TARGETS), { kind: "graduate" });
  });

  test("tinggal kelas diusulkan ke kelas setingkat dengan jurusan dan rombel yang paling mirip", () => {
    assert.equal(proposeRepeat(cls(1, 11, RPL, 2, "XI RPL 2"), TARGETS), XI_RPL_2);
    assert.equal(proposeRepeat(cls(1, 11, RPL, 5, "XI RPL 5"), TARGETS), XI_RPL_1);
    assert.equal(proposeRepeat(cls(1, 11, 9, 1, "XI MM 1"), TARGETS), XI_RPL_1);
    assert.equal(proposeRepeat(cls(1, 13, RPL, 1, "XIII RPL 1"), TARGETS), null);
  });

  test("kelas tujuan harus setingkat di atas (naik) atau setingkat (tinggal kelas); lulus hanya dari XII", () => {
    assert.equal(isValidTarget({ grade: 11 }, { grade: 12 }, "promote"), true);
    assert.equal(isValidTarget({ grade: 11 }, { grade: 11 }, "promote"), false);
    assert.equal(isValidTarget({ grade: 11 }, { grade: 11 }, "repeat"), true);
    assert.equal(isValidTarget({ grade: 11 }, { grade: 10 }, "repeat"), false);
    assert.equal(canGraduate({ grade: 11 }), false);
    assert.equal(canGraduate({ grade: 12 }), true);
  });

  test("ringkasan pratinjau", () => {
    assert.equal(promotionSummary("XI RPL 1", "XII RPL 1", 30, 1), "XI RPL 1 → XII RPL 1: 30 siswa naik, 1 tinggal kelas.");
    assert.equal(promotionSummary("X RPL 1", "XI RPL 1", 32, 0), "X RPL 1 → XI RPL 1: 32 siswa naik.");
    assert.equal(promotionSummary("XII RPL 1", null, 31, 1), "XII RPL 1: 31 siswa lulus, 1 tinggal kelas.");
  });
});
