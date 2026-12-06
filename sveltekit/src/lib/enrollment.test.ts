import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { joinDateFor, planExit, planMove, type EnrollmentRow } from "./enrollment";

const d = (date: string) => new Date(`${date}T00:00:00Z`);
const row = (id: number, classId: number, joinedAt: string, leftAt: string | null = null): EnrollmentRow => ({
  id,
  classId,
  joinedAt: d(joinedAt),
  leftAt: leftAt ? d(leftAt) : null,
});

describe("pindah kelas (I4-05)", () => {
  test("pindah di tengah semester: riwayat lama ditutup sehari sebelumnya", () => {
    assert.deepEqual(planMove([row(1, 10, "2026-07-01")], "2026-12-08", 11), {
      kind: "move",
      close: { id: 1, leftAt: "2026-12-07" },
      create: { joinedAt: "2026-12-08", leftAt: null },
    });
  });

  test("tanggal mulai sama dengan tanggal masuk: koreksi kelas yang salah input", () => {
    assert.deepEqual(planMove([row(1, 10, "2026-07-01")], "2026-07-01", 11), { kind: "correct", enrollmentId: 1 });
  });

  test("sudah di kelas tujuan pada tanggal itu", () => {
    assert.deepEqual(planMove([row(1, 10, "2026-07-01")], "2026-09-01", 10), { kind: "same" });
  });

  test("riwayat baru mengikuti akhir riwayat lama, sehingga hasil kenaikan kelas tidak bertabrakan", () => {
    const rows = [row(1, 10, "2026-07-01", "2027-06-30"), row(2, 20, "2027-07-01")];
    assert.deepEqual(planMove(rows, "2027-01-04", 11), {
      kind: "move",
      close: { id: 1, leftAt: "2027-01-03" },
      create: { joinedAt: "2027-01-04", leftAt: "2027-06-30" },
    });
  });

  test("belum terdaftar pada tanggal itu: riwayat baru berakhir sebelum riwayat berikutnya", () => {
    assert.deepEqual(planMove([row(2, 20, "2027-07-01")], "2027-03-01", 11), {
      kind: "move",
      close: null,
      create: { joinedAt: "2027-03-01", leftAt: "2027-06-30" },
    });
    assert.deepEqual(planMove([], "2026-12-03", 11), {
      kind: "move",
      close: null,
      create: { joinedAt: "2026-12-03", leftAt: null },
    });
  });
});

describe("keluar, pindah sekolah, lulus (I4-05)", () => {
  test("riwayat yang berjalan ditutup pada hari terakhir, riwayat sesudahnya dihapus", () => {
    const rows = [row(1, 10, "2026-07-01", "2027-06-30"), row(2, 20, "2027-07-01")];
    assert.deepEqual(planExit(rows, "2026-12-08"), { close: { id: 1, leftAt: "2026-12-08" }, removeIds: [2] });
  });

  test("lulus di akhir tahun ajaran: riwayat yang sudah berakhir tanggal itu tidak diubah", () => {
    assert.deepEqual(planExit([row(1, 10, "2026-07-01", "2027-06-30")], "2027-06-30"), { close: null, removeIds: [] });
  });
});

describe("tanggal masuk siswa baru", () => {
  const year = { startDate: d("2026-07-01"), endDate: d("2027-06-30") };
  test("hari ini jika tahun ajaran sedang berjalan", () => assert.equal(joinDateFor(year, "2026-12-03"), "2026-12-03"));
  test("awal tahun ajaran jika belum dimulai", () => assert.equal(joinDateFor(year, "2026-06-15"), "2026-07-01"));
  test("tidak bisa jika tahun ajaran sudah selesai", () => assert.equal(joinDateFor(year, "2027-07-02"), null));
});
