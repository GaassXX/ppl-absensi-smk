import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { checkLocation, haversineDistanceM, locationFlags } from "./geo";

const school = { latitude: -6.17511, longitude: 106.865039, radiusM: 100 };

describe("haversineDistanceM", () => {
  test("titik yang sama berjarak 0", () => {
    assert.equal(haversineDistanceM(school, school), 0);
  });

  test("1 derajat lintang sekitar 111,2 km", () => {
    const d = haversineDistanceM({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    assert.ok(Math.abs(d - 111_195) < 10, `jarak ${d}`);
  });

  test("Monas ke Bundaran HI sekitar 2,2 km", () => {
    const monas = { latitude: -6.1753924, longitude: 106.8271528 };
    const bundaranHI = { latitude: -6.1949, longitude: 106.823 };
    const d = haversineDistanceM(monas, bundaranHI);
    assert.ok(d > 2_000 && d < 2_400, `jarak ${d}`);
  });

  test("simetris", () => {
    const a = { latitude: -6.2, longitude: 106.8 };
    assert.equal(haversineDistanceM(a, school), haversineDistanceM(school, a));
  });
});

describe("checkLocation", () => {
  // 0,0005 derajat lintang = sekitar 55 m
  const near = { latitude: school.latitude + 0.0005, longitude: school.longitude };
  const far = { latitude: school.latitude + 0.002, longitude: school.longitude }; // sekitar 222 m

  test("di dalam radius dengan akurasi baik diterima", () => {
    const r = checkLocation({ ...near, accuracyM: 20 }, school, 50);
    assert.equal(r.ok, true);
    if (r.ok) assert.ok(r.distanceM > 50 && r.distanceM < 60);
  });

  test("di luar radius ditolak dengan jaraknya", () => {
    const r = checkLocation({ ...far, accuracyM: 10 }, school, 50);
    assert.equal(r.ok, false);
    assert.equal(!r.ok && r.reason, "OUTSIDE");
  });

  test("akurasi buruk ditolak walau titiknya di dalam radius", () => {
    const r = checkLocation({ ...school, accuracyM: 80 }, school, 50);
    assert.deepEqual(r, { ok: false, reason: "ACCURACY", accuracyM: 80, maxAccuracyM: 50 });
  });

  test("akurasi tepat di batas masih diterima", () => {
    assert.equal(checkLocation({ ...school, accuracyM: 50 }, school, 50).ok, true);
  });

  test("akurasi tidak valid (NaN) ditolak", () => {
    assert.equal(checkLocation({ ...school, accuracyM: Number.NaN }, school, 50).ok, false);
  });
});

describe("locationFlags", () => {
  const real = (latitude: number, longitude: number, accuracyM: number | null = 6, distanceM: number | null = 23) => ({
    latitude,
    longitude,
    accuracyM,
    distanceM,
  });

  test("lokasi wajar tidak diberi tanda", () => {
    const flags = locationFlags([
      { id: 1, locations: [real(-6.1752001, 106.8651234), real(-6.1751456, 106.8650987, 12, 8)] },
      { id: 2, locations: [real(-6.1751789, 106.8651002)] },
      { id: 3, locations: [] },
    ]);
    assert.equal(flags.size, 0);
  });

  test("akurasi di bawah 1 m dan titik tepat di pusat lokasi diberi tanda", () => {
    const flags = locationFlags([
      { id: 1, locations: [{ ...school, accuracyM: 0, distanceM: 0 }] },
      { id: 2, locations: [real(-6.1751789, 106.8651002, 0.4)] },
      { id: 3, locations: [real(-6.1751789, 106.8659999, null, null)] },
    ]);
    assert.deepEqual(flags.get(1), [
      "Akurasi GPS tertulis 0 m, padahal GPS asli selalu meleset beberapa meter.",
      "Tepat di titik pusat lokasi absen. GPS asli hampir tidak pernah setepat ini.",
    ]);
    assert.deepEqual(flags.get(2), ["Akurasi GPS tertulis 0,4 m, padahal GPS asli selalu meleset beberapa meter."]);
    assert.equal(flags.has(3), false); // akurasi atau jarak yang tidak tercatat tidak dianggap curang
  });

  test("koordinat yang sama persis dengan siswa lain diberi tanda di kedua siswa", () => {
    const shared = real(-6.1752001, 106.8651234);
    const flags = locationFlags([
      { id: 1, locations: [shared] },
      { id: 2, locations: [real(-6.1751789, 106.8651002), shared] }, // absen selesai di titik Rizky
      { id: 3, locations: [shared] },
      { id: 4, locations: [real(-6.1752002, 106.8651234)] }, // beda 1 angka di desimal ke-7
    ]);
    assert.deepEqual(flags.get(1), ["Koordinatnya sama persis dengan 2 siswa lain di sesi ini."]);
    assert.deepEqual(flags.get(2), ["Koordinatnya sama persis dengan 2 siswa lain di sesi ini."]);
    assert.equal(flags.has(4), false);
  });

  test("absen masuk dan absen selesai siswa yang sama di titik yang sama tidak diberi tanda", () => {
    const here = real(-6.1752001, 106.8651234);
    assert.equal(locationFlags([{ id: 1, locations: [here, { ...here }] }]).size, 0);
  });
});
