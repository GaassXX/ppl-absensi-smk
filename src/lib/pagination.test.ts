import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { groupBy, pageCount, pageOf } from "./pagination";

const list = Array.from({ length: 12 }, (_, i) => i + 1);

describe("pembagian halaman (D-31)", () => {
  test("jumlah halaman dibulatkan ke atas, paling sedikit 1", () => {
    assert.equal(pageCount(12, 5), 3);
    assert.equal(pageCount(10, 5), 2);
    assert.equal(pageCount(0, 5), 1);
  });

  test("halaman terakhir berisi sisanya", () => {
    assert.deepEqual(pageOf(list, 1, 5), { page: 1, pages: 3, items: [1, 2, 3, 4, 5] });
    assert.deepEqual(pageOf(list, 3, 5), { page: 3, pages: 3, items: [11, 12] });
  });

  test("nomor di luar batas dipindah ke halaman terdekat", () => {
    assert.equal(pageOf(list, 9, 5).page, 3);
    assert.equal(pageOf(list, 0, 5).page, 1);
    assert.equal(pageOf(list, Number.NaN, 5).page, 1);
    assert.deepEqual(pageOf([], 2, 5), { page: 1, pages: 1, items: [] });
  });
});

describe("kelompok per kunci", () => {
  test("urutan kelompok mengikuti baris pertamanya, urutan di dalam kelompok tetap", () => {
    const rows = [
      { day: "2026-12-18", id: 3 },
      { day: "2026-12-18", id: 2 },
      { day: "2026-12-17", id: 1 },
    ];
    assert.deepEqual(
      groupBy(rows, (r) => r.day),
      [
        { key: "2026-12-18", items: [rows[0], rows[1]] },
        { key: "2026-12-17", items: [rows[2]] },
      ],
    );
  });
});
