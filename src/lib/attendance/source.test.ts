import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  classLabel,
  eventAffects,
  includesClass,
  participantWhere,
  sessionClasses,
  sessionHeading,
  sessionHours,
  sessionKind,
} from "./source";

const time = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);
const XI_RPL_1 = { id: 11, name: "XI RPL 1" };
const XI_RPL_2 = { id: 12, name: "XI RPL 2" };
const X_TKJ_1 = { id: 10, name: "X TKJ 1" };
const NO_DAILY = { dailyClass: null, startTime: null, endTime: null };
const lesson = {
  schedule: { class: XI_RPL_1, subject: { name: "Basis Data" }, startTime: time("07:00"), endTime: time("08:30") },
  event: null,
  ...NO_DAILY,
};
const daily = { schedule: null, event: null, dailyClass: XI_RPL_1, startTime: time("07:00"), endTime: time("15:30") };
const event = (classes: { id: number; name: string }[]) => ({
  schedule: null,
  event: { name: "Class Meeting", classes: classes.map((c) => ({ class: c })), startTime: time("08:00"), endTime: time("11:00") },
  ...NO_DAILY,
});

describe("sumber sesi (MD-09)", () => {
  test("sesi pelajaran: satu kelas dari jadwal", () => {
    assert.deepEqual(sessionClasses(lesson), [XI_RPL_1]);
    assert.equal(sessionHeading(lesson), "Basis Data · XI RPL 1");
    assert.deepEqual(sessionHours(lesson), { start: "07:00", end: "08:30" });
  });
  test("sesi kegiatan untuk kelas tertentu", () => {
    const s = event([X_TKJ_1, XI_RPL_1]);
    assert.deepEqual(sessionClasses(s), [X_TKJ_1, XI_RPL_1]);
    assert.equal(sessionHeading(s), "Kegiatan: Class Meeting · X TKJ 1, XI RPL 1");
    assert.deepEqual(sessionHours(s), { start: "08:00", end: "11:00" });
  });
  test("sesi kegiatan tanpa daftar kelas berarti semua kelas", () => {
    const s = event([]);
    assert.equal(sessionClasses(s), null);
    assert.equal(classLabel(sessionClasses(s)), "Semua kelas");
    assert.equal(includesClass(sessionClasses(s), 99), true);
  });
  test("siswa dari kelas lain bukan peserta", () => {
    assert.equal(includesClass(sessionClasses(lesson), XI_RPL_2.id), false);
  });
  test("kegiatan tanpa jam tidak bisa menjadi sesi", () => {
    assert.throws(() =>
      sessionHours({ schedule: null, event: { name: "x", classes: [], startTime: null, endTime: null }, ...NO_DAILY }),
    );
  });
  test("D-28: absen harian untuk satu kelas, jamnya dari sesi itu", () => {
    assert.deepEqual(sessionClasses(daily), [XI_RPL_1]);
    assert.equal(sessionHeading(daily), "Absen harian · XI RPL 1");
    assert.deepEqual(sessionHours(daily), { start: "07:00", end: "15:30" });
    assert.deepEqual([sessionKind(lesson), sessionKind(event([])), sessionKind(daily)], ["KBM", "KEGIATAN", "HARIAN"]);
  });
});

describe("eventAffects (MD-07)", () => {
  test("daftar kelas kosong berlaku untuk semua kelas", () => assert.equal(eventAffects({ classes: [] }, X_TKJ_1.id), true));
  test("hanya kelas yang disebut", () => {
    const e = { classes: [{ class: XI_RPL_1 }] };
    assert.equal(eventAffects(e, XI_RPL_1.id), true);
    assert.equal(eventAffects(e, XI_RPL_2.id), false);
  });
});

describe("participantWhere (iterasi 4: peserta dari riwayat kelas)", () => {
  test("peserta sesi pelajaran: terdaftar di kelas jadwal pada tanggal sesi", () => {
    const day = new Date("2026-12-07T00:00:00Z");
    assert.deepEqual(participantWhere([XI_RPL_1], "2026-12-07"), {
      // Filter relasi Drizzle (MG-09): pengganti `some` di Prisma, menjadi `exists (...)` di SQL.
      enrollments: {
        joinedAt: { lte: day },
        OR: [{ leftAt: { isNull: true } }, { leftAt: { gte: day } }],
        classId: { in: [11] },
      },
    });
  });
  test("semua kelas: cukup terdaftar di kelas mana pun pada tanggal itu", () => {
    const where = participantWhere(null, "2026-12-07");
    assert.equal("classId" in where.enrollments, false);
  });
});
