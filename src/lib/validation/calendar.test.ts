import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { eventSchema } from "./calendar";

const base = { name: "Class Meeting", type: "KEGIATAN", dateFrom: "2026-12-14", dateTo: "2026-12-16", classNames: [] };
const errors = (input: Record<string, unknown>) => {
  const r = eventSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("eventSchema (MD-07, MD-09)", () => {
  test("kegiatan tanpa absensi cukup nama dan tanggal", () => assert.deepEqual(errors(base), []));
  test("libur tidak memerlukan jam walaupun penanggung jawab terisi", () => {
    assert.deepEqual(errors({ ...base, type: "LIBUR", teacherId: "1" }), []);
  });
  test("kegiatan dengan penanggung jawab wajib punya jam", () => {
    assert.deepEqual(errors({ ...base, teacherId: "1" }), ["startTime", "endTime"]);
    assert.deepEqual(errors({ ...base, teacherId: "1", startTime: "10:00", endTime: "09:00" }), ["endTime"]);
    assert.deepEqual(errors({ ...base, teacherId: "1", startTime: "08:00", endTime: "11:00" }), []);
  });
  test("lokasi diisi lengkap atau dikosongkan semua", () => {
    const withTeacher = { ...base, teacherId: "1", startTime: "08:00", endTime: "11:00" };
    assert.deepEqual(errors({ ...withTeacher, latitude: "-6.2", longitude: "", radiusM: "" }), ["longitude", "radiusM"]);
    assert.deepEqual(errors({ ...withTeacher, latitude: "-6,2", longitude: "106.8", radiusM: "200" }), []);
  });
  test("rentang tanggal terbalik atau terlalu panjang ditolak", () => {
    assert.deepEqual(errors({ ...base, dateTo: "2026-12-13" }), ["dateTo"]);
    assert.deepEqual(errors({ ...base, dateTo: "2027-03-01" }), ["dateTo"]);
  });
});
