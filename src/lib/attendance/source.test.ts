import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { classLabel, eventAffects, includesClass, sessionClasses, sessionHeading, sessionHours } from "./source";

const time = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);
const lesson = {
  schedule: { className: "XI RPL 1", subject: "Basis Data", startTime: time("07:00"), endTime: time("08:30") },
  event: null,
};
const event = (classNames: string[]) => ({
  schedule: null,
  event: { name: "Class Meeting", classNames, startTime: time("08:00"), endTime: time("11:00") },
});

describe("sumber sesi (MD-09)", () => {
  test("sesi pelajaran: satu kelas dari jadwal", () => {
    assert.deepEqual(sessionClasses(lesson), ["XI RPL 1"]);
    assert.equal(sessionHeading(lesson), "Basis Data · XI RPL 1");
    assert.deepEqual(sessionHours(lesson), { start: "07:00", end: "08:30" });
  });
  test("sesi kegiatan untuk kelas tertentu", () => {
    const s = event(["X TKJ 1", "XI RPL 1"]);
    assert.deepEqual(sessionClasses(s), ["X TKJ 1", "XI RPL 1"]);
    assert.equal(sessionHeading(s), "Kegiatan: Class Meeting · X TKJ 1, XI RPL 1");
    assert.deepEqual(sessionHours(s), { start: "08:00", end: "11:00" });
  });
  test("sesi kegiatan tanpa daftar kelas berarti semua kelas", () => {
    const s = event([]);
    assert.equal(sessionClasses(s), null);
    assert.equal(classLabel(sessionClasses(s)), "Semua kelas");
    assert.equal(includesClass(sessionClasses(s), "XII TKJ 2"), true);
  });
  test("siswa dari kelas lain bukan peserta", () => {
    assert.equal(includesClass(sessionClasses(lesson), "XI RPL 2"), false);
  });
  test("kegiatan tanpa jam tidak bisa menjadi sesi", () => {
    assert.throws(() => sessionHours({ schedule: null, event: { name: "x", classNames: [], startTime: null, endTime: null } }));
  });
});

describe("eventAffects (MD-07)", () => {
  test("daftar kelas kosong berlaku untuk semua kelas", () => assert.equal(eventAffects({ classNames: [] }, "X TKJ 1"), true));
  test("hanya kelas yang disebut", () => {
    assert.equal(eventAffects({ classNames: ["XII RPL 1"] }, "XII RPL 1"), true);
    assert.equal(eventAffects({ classNames: ["XII RPL 1"] }, "XI RPL 1"), false);
  });
});
