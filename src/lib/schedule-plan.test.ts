import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { findClash, planScheduleCopy, type CopySource } from "./schedule-plan";

const source = (over: Partial<CopySource> = {}): CopySource => ({
  id: 1,
  classId: 10,
  className: "XI RPL 1",
  teacherId: 1,
  teacherName: "Budi",
  teacherActive: true,
  subjectId: 5,
  subjectName: "Basis Data",
  subjectActive: true,
  day: 1,
  start: "07:00",
  end: "08:30",
  ...over,
});

describe("bentrok jadwal (I4-07)", () => {
  test("guru atau kelas sama, hari sama, jam beririsan", () => {
    const a = { classId: 1, teacherId: 1, subjectId: 1, day: 1, start: "07:00", end: "08:30" };
    assert.ok(findClash({ ...a, classId: 2 }, [a]), "guru sama");
    assert.ok(findClash({ ...a, teacherId: 2 }, [a]), "kelas sama");
    assert.equal(findClash({ ...a, start: "08:30", end: "10:00" }, [a]), undefined, "bersambung tidak bentrok");
    assert.equal(findClash({ ...a, day: 2 }, [a]), undefined, "hari lain");
    assert.equal(findClash({ ...a, classId: 2, teacherId: 2 }, [a]), undefined, "guru dan kelas lain");
  });
});

describe("salin jadwal dari semester lain (I4-07)", () => {
  test("tahun ajaran sama: kelas tetap", () => {
    const plan = planScheduleCopy([source()], { sameYear: true, targetClasses: [{ id: 10, name: "XI RPL 1" }], existing: [] });
    assert.equal(plan.create.length, 1);
    assert.equal(plan.create[0].classId, 10);
    assert.deepEqual(plan.skipped, []);
  });

  test("tahun ajaran lain: kelas dicocokkan berdasarkan nama, yang tidak ada dilaporkan", () => {
    const plan = planScheduleCopy([source(), source({ id: 2, classId: 11, className: "XI RPL 3", day: 2 })], {
      sameYear: false,
      targetClasses: [{ id: 20, name: "XI RPL 1" }],
      existing: [],
    });
    assert.deepEqual(
      plan.create.map((c) => [c.sourceId, c.classId, c.className]),
      [[1, 20, "XI RPL 1"]],
    );
    assert.deepEqual(
      plan.skipped.map((s) => [s.source.id, s.reason]),
      [[2, "Kelas XI RPL 3 tidak ada di tahun ajaran tujuan."]],
    );
  });

  test("mapel atau guru nonaktif, jadwal yang sudah ada, dan bentrok dilewati beserta alasannya", () => {
    const existing = [{ classId: 10, teacherId: 1, subjectId: 5, day: 1, start: "07:00", end: "08:30" }];
    const plan = planScheduleCopy(
      [
        source(),
        source({ id: 2, day: 2, subjectActive: false }),
        source({ id: 3, day: 3, teacherActive: false }),
        source({ id: 4, day: 1, start: "08:00", end: "09:00", subjectId: 6, teacherId: 2 }),
        source({ id: 5, day: 4, classId: 10 }),
        source({ id: 6, day: 4, classId: 12, className: "XI RPL 2" }),
      ],
      {
        sameYear: true,
        targetClasses: [
          { id: 10, name: "XI RPL 1" },
          { id: 12, name: "XI RPL 2" },
        ],
        existing,
      },
    );
    assert.deepEqual(
      plan.create.map((c) => c.sourceId),
      [5],
    );
    assert.deepEqual(
      plan.skipped.map((s) => [s.source.id, s.reason]),
      [
        [1, "Sudah ada di semester tujuan."],
        [4, "Bentrok dengan jadwal lain pada Senin 07:00-08:30 (kelas yang sama)."],
        [2, "Mapel Basis Data sudah nonaktif."],
        [3, "Akun guru Budi nonaktif."],
        [6, "Bentrok dengan jadwal lain pada Kamis 07:00-08:30 (guru yang sama)."],
      ],
    );
  });
});
