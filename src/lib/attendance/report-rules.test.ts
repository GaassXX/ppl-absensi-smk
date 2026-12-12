import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  addToCounts,
  clipEnrollment,
  countClassSessions,
  emptyCounts,
  finalize,
  holidayDates,
  isCheckoutMissing,
  isSchoolDay,
  leaveDays,
  leaveFor,
  needsAttention,
  rosterStatus,
  statusFor,
  sumCounts,
  weekdayOf,
  type LeaveRecord,
} from "./report-rules";

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);
const approved = (type: LeaveRecord["type"]) => ({ type, status: "APPROVED" as const });
const pending = (type: LeaveRecord["type"]) => ({ type, status: "PENDING" as const });

describe("statusFor (MD-02: alpa dihitung saat query)", () => {
  test("ada catatan hadir: status dari catatan, walaupun ada izin", () => {
    assert.equal(statusFor({ status: "TERLAMBAT" }, approved("IZIN"), false), "TERLAMBAT");
  });
  test("tanpa catatan, sedang PKL: PKL (bukan alpa)", () => {
    assert.equal(statusFor(undefined, approved("PKL"), false), "PKL");
    assert.equal(rosterStatus(undefined, approved("PKL")), "PKL");
  });
  test("tanpa catatan, dispensasi disetujui: DISPENSASI (bukan alpa)", () => {
    assert.equal(statusFor(undefined, approved("DISPENSASI"), false), "DISPENSASI");
  });
  test("PU-10: izin masih menunggu, sesi sudah berakhir: MENUNGGU (bukan alpa)", () => {
    assert.equal(statusFor(undefined, pending("SAKIT"), false), "MENUNGGU");
  });
  test("PU-10: izin masih menunggu, sesi masih berjalan: MENUNGGU", () => {
    assert.equal(statusFor(undefined, pending("IZIN"), true), "MENUNGGU");
  });
  test("izin ditolak: sesi menjadi alpa", () => {
    assert.equal(statusFor(undefined, { type: "IZIN", status: "REJECTED" }, false), "ALPA");
  });
  test("tanpa catatan dan tanpa izin, sesi sudah berakhir: ALPA", () => {
    assert.equal(statusFor(undefined, undefined, false), "ALPA");
  });
  test("tanpa catatan, sesi masih berjalan: BELUM (belum alpa)", () => {
    assert.equal(statusFor(undefined, undefined, true), "BELUM");
  });
});

describe("rosterStatus (daftar hadir, beranda siswa, dashboard)", () => {
  test("catatan hadir lebih kuat daripada izin", () =>
    assert.equal(rosterStatus({ status: "HADIR" }, approved("SAKIT")), "HADIR"));
  test("izin disetujui", () => assert.equal(rosterStatus(undefined, approved("SAKIT")), "SAKIT"));
  test("izin menunggu", () => assert.equal(rosterStatus(undefined, pending("IZIN")), "MENUNGGU_IZIN"));
  test("tanpa izin", () => assert.equal(rosterStatus(undefined, undefined), "BELUM"));
});

describe("leaveFor", () => {
  const leaves: LeaveRecord[] = [
    { studentId: 1, type: "SAKIT", status: "APPROVED", dateFrom: d("2026-11-02"), dateTo: d("2026-11-03") },
    { studentId: 2, type: "DISPENSASI", status: "APPROVED", dateFrom: d("2026-11-02"), dateTo: d("2026-11-02") },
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
  test("yang disetujui didahulukan daripada yang menunggu; yang ditolak diabaikan", () => {
    const mixed: LeaveRecord[] = [
      { studentId: 5, type: "IZIN", status: "REJECTED", dateFrom: d("2026-11-02"), dateTo: d("2026-11-02") },
      { studentId: 5, type: "IZIN", status: "PENDING", dateFrom: d("2026-11-02"), dateTo: d("2026-11-04") },
      { studentId: 5, type: "DISPENSASI", status: "APPROVED", dateFrom: d("2026-11-02"), dateTo: d("2026-11-02") },
    ];
    assert.deepEqual(leaveFor(mixed, 5, "2026-11-02"), mixed[2]);
    assert.deepEqual(leaveFor(mixed, 5, "2026-11-03"), mixed[1]);
    assert.equal(leaveFor(mixed.slice(0, 1), 5, "2026-11-02"), undefined);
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
    const a = finalize({ ...emptyCounts(), HADIR: 2, ALPA: 1, manual: 1, hariSakit: 2 });
    const b = finalize({ ...emptyCounts(), DISPENSASI: 1, ALPA: 1, MENUNGGU: 1, hariIzin: 1 });
    const t = sumCounts([a, b]);
    assert.deepEqual(
      [t.HADIR, t.DISPENSASI, t.MENUNGGU, t.ALPA, t.manual, t.hariIzin, t.hariSakit, t.total, t.percent],
      [2, 1, 1, 2, 1, 1, 2, 6, 50],
    );
  });
  test("PU-10: izin menunggu ikut total, sehingga persentase tidak berubah saat diputuskan", () => {
    const c = emptyCounts();
    addToCounts(c, "HADIR", { status: "HADIR", checkOutAt: new Date(), method: "QR" }, false);
    addToCounts(c, "MENUNGGU", undefined, false);
    finalize(c);
    assert.deepEqual([c.MENUNGGU, c.ALPA, c.total, c.percent], [1, 0, 2, 50]);
  });
  test("D-27: sesi PKL tidak dihitung hadir maupun tidak hadir, dan tidak masuk total", () => {
    const c = emptyCounts();
    addToCounts(c, "HADIR", { status: "HADIR", checkOutAt: new Date(), method: "QR" }, false);
    addToCounts(c, "ALPA", undefined, false);
    addToCounts(c, "PKL", undefined, false);
    addToCounts(c, "PKL", undefined, false);
    finalize(c);
    assert.deepEqual([c.PKL, c.total, c.percent], [2, 2, 50]);
  });
  test("D-27: siswa yang seluruh periodenya PKL tidak punya persentase", () => {
    const c = finalize({ ...emptyCounts(), PKL: 5 });
    assert.deepEqual([c.total, c.percent], [0, null]);
    assert.equal(sumCounts([c, finalize({ ...emptyCounts(), PKL: 1, HADIR: 1 })]).PKL, 6);
  });
  test("hari izin/sakit tidak memengaruhi total dan persentase", () => {
    const c = finalize({ ...emptyCounts(), HADIR: 1, hariSakit: 3 });
    assert.deepEqual([c.total, c.percent], [1, 100]);
  });
});

describe("hari efektif dan hari izin/sakit (PU-11, D-04 pilihan c)", () => {
  // Oktober 2026: tanggal 5 dan 12 hari Senin, 7 dan 14 hari Rabu.
  const schoolDays = { weekdays: new Set([1, 3]), holidays: new Set(["2026-10-12"]), sessionDates: new Set(["2026-10-06"]) };

  test("weekdayOf: 1 = Senin ... 7 = Minggu", () => {
    assert.deepEqual(["2026-10-05", "2026-10-07", "2026-10-11"].map(weekdayOf), [1, 3, 7]);
  });
  test("isSchoolDay per semester (iterasi 4): hari jadwal mengikuti semester tanggal itu", () => {
    const perSemester = {
      weekdays: new Set<number>(),
      periods: [
        { from: "2026-07-13", to: "2026-12-18", weekdays: new Set([1, 3]) },
        { from: "2027-01-04", to: "2027-06-18", weekdays: new Set([2]) },
      ],
      holidays: new Set<string>(),
      sessionDates: new Set(["2026-12-21"]),
    };
    assert.equal(isSchoolDay("2026-10-05", perSemester), true); // Senin, semester Ganjil
    assert.equal(isSchoolDay("2026-10-06", perSemester), false); // Selasa, bukan hari jadwal Ganjil
    assert.equal(isSchoolDay("2027-01-05", perSemester), true); // Selasa, semester Genap
    assert.equal(isSchoolDay("2027-01-04", perSemester), false); // Senin, bukan hari jadwal Genap
    assert.equal(isSchoolDay("2026-12-28", perSemester), false); // libur antarsemester
    assert.equal(isSchoolDay("2026-12-21", perSemester), true); // di luar semester, tetapi ada sesi dibuka
  });
  test("isSchoolDay: hari jadwal, bukan libur, atau ada sesi dibuka", () => {
    assert.equal(isSchoolDay("2026-10-05", schoolDays), true); // Senin
    assert.equal(isSchoolDay("2026-10-08", schoolDays), false); // Kamis tanpa jadwal
    assert.equal(isSchoolDay("2026-10-12", schoolDays), false); // Senin tetapi libur
    assert.equal(isSchoolDay("2026-10-06", schoolDays), true); // Selasa, tetapi ada sesi dibuka
  });
  test("holidayDates: hanya LIBUR, dipotong ke periode", () => {
    const events = [
      { type: "LIBUR", dateFrom: d("2026-09-30"), dateTo: d("2026-10-02") },
      { type: "KEGIATAN", dateFrom: d("2026-10-05"), dateTo: d("2026-10-05") },
    ];
    assert.deepEqual([...holidayDates(events, "2026-10-01", "2026-10-31")], ["2026-10-01", "2026-10-02"]);
  });
  test("leaveDays: hari sekolah yang tertutup izin/sakit disetujui, tanpa libur, sampai batas periode", () => {
    const leaves: LeaveRecord[] = [
      { studentId: 1, type: "SAKIT", status: "APPROVED", dateFrom: d("2026-10-05"), dateTo: d("2026-10-14") },
      { studentId: 1, type: "IZIN", status: "PENDING", dateFrom: d("2026-10-19"), dateTo: d("2026-10-19") },
      { studentId: 1, type: "DISPENSASI", status: "APPROVED", dateFrom: d("2026-10-21"), dateTo: d("2026-10-21") },
      { studentId: 1, type: "PKL", status: "APPROVED", dateFrom: d("2026-10-26"), dateTo: d("2026-10-28") },
      { studentId: 2, type: "IZIN", status: "APPROVED", dateFrom: d("2026-10-05"), dateTo: d("2026-10-05") },
    ];
    const base = { from: "2026-10-01", to: "2026-10-31", schoolDays, attendedDates: new Set<string>() };
    // 5 (Senin), 6 (ada sesi), 7 (Rabu), 14 (Rabu); 12 libur; 8, 9, 13 bukan hari jadwal.
    assert.deepEqual(leaveDays(leaves, 1, base), { hariIzin: 0, hariSakit: 4 });
    assert.deepEqual(leaveDays(leaves, 1, { ...base, to: "2026-10-07" }), { hariIzin: 0, hariSakit: 3 });
    assert.deepEqual(leaveDays(leaves, 1, { ...base, from: "2026-10-07" }), { hariIzin: 0, hariSakit: 2 });
    assert.deepEqual(leaveDays(leaves, 2, base), { hariIzin: 1, hariSakit: 0 });
  });
  test("leaveDays: hari ketika siswa tetap hadir di salah satu pelajaran tidak dihitung", () => {
    const leaves: LeaveRecord[] = [
      { studentId: 1, type: "IZIN", status: "APPROVED", dateFrom: d("2026-10-05"), dateTo: d("2026-10-07") },
    ];
    const result = leaveDays(leaves, 1, {
      from: "2026-10-01",
      to: "2026-10-31",
      schoolDays,
      attendedDates: new Set(["2026-10-05"]),
    });
    assert.deepEqual(result, { hariIzin: 2, hariSakit: 0 });
  });
});

describe("needsAttention (MD-08)", () => {
  const t = { alpaMin: 3, lateMin: 5 };
  test("di bawah batas: tidak perlu perhatian", () => assert.deepEqual(needsAttention({ ALPA: 2, TERLAMBAT: 4 }, t), []));
  test("tepat di batas alpa", () => assert.deepEqual(needsAttention({ ALPA: 3, TERLAMBAT: 0 }, t), ["ALPA"]));
  test("terlambat melewati batas", () => assert.deepEqual(needsAttention({ ALPA: 0, TERLAMBAT: 6 }, t), ["TERLAMBAT"]));
  test("keduanya", () => assert.deepEqual(needsAttention({ ALPA: 4, TERLAMBAT: 5 }, t), ["ALPA", "TERLAMBAT"]));
});

describe("riwayat kelas dalam rekap (iterasi 4, rencana bagian 5.3)", () => {
  const STUDENT = 1;
  const hadir = { status: "HADIR" as const, checkOutAt: d("2026-10-01"), method: "QR" as const };
  const count = (
    enrollment: { joinedAt: Date; leftAt: Date | null },
    sessions: { id: number; date: string }[],
    attended: number[],
    period: [string, string],
  ) =>
    finalize(
      countClassSessions({
        studentId: STUDENT,
        segments: [clipEnrollment(enrollment, ...period)],
        sessions: sessions.map((s) => ({ ...s, open: false })),
        attendanceFor: (id) => (attended.includes(id) ? hadir : undefined),
        leaves: [],
      }).counts,
    );

  test("clipEnrollment: riwayat kelas dipotong ke periode, leftAt kosong berarti sampai akhir periode", () => {
    assert.deepEqual(clipEnrollment({ joinedAt: d("2026-07-13"), leftAt: d("2026-10-14") }, "2026-10-01", "2026-10-31"), {
      from: "2026-10-01",
      to: "2026-10-14",
    });
    assert.deepEqual(clipEnrollment({ joinedAt: d("2026-10-15"), leftAt: null }, "2026-10-01", "2026-10-31"), {
      from: "2026-10-15",
      to: "2026-10-31",
    });
  });

  test("pindah kelas di tengah semester: tidak alpa di kelas baru sebelum tanggal masuk, sesi di kelas lama tetap terhitung", () => {
    const period: [string, string] = ["2026-10-01", "2026-10-31"];
    // Pindah dari XI RPL 1 ke XI RPL 2 mulai 15 Oktober.
    const oldClass = { joinedAt: d("2026-07-13"), leftAt: d("2026-10-14") };
    const newClass = { joinedAt: d("2026-10-15"), leftAt: null };
    const oldSessions = [
      { id: 1, date: "2026-10-01" }, // hadir
      { id: 2, date: "2026-10-14" }, // tidak absen: alpa
      { id: 3, date: "2026-10-20" }, // sudah pindah: tidak dihitung
    ];
    const newSessions = [
      { id: 11, date: "2026-10-01" }, // belum masuk: tidak dihitung
      { id: 12, date: "2026-10-15" }, // hadir
      { id: 13, date: "2026-10-20" }, // tidak absen: alpa
    ];
    const attended = [1, 12];

    const old = count(oldClass, oldSessions, attended, period);
    assert.deepEqual([old.HADIR, old.ALPA, old.total, old.percent], [1, 1, 2, 50]);
    const now = count(newClass, newSessions, attended, period);
    assert.deepEqual([now.HADIR, now.ALPA, now.total, now.percent], [1, 1, 2, 50]);
  });

  test("kenaikan kelas: rekap tahun lalu tidak berubah setelah riwayat kelasnya ditutup", () => {
    const lastYear: [string, string] = ["2026-07-01", "2027-06-30"];
    const sessions = [
      { id: 1, date: "2026-08-03" },
      { id: 2, date: "2027-03-01" },
      { id: 3, date: "2027-06-14" },
    ];
    const before = count({ joinedAt: d("2026-07-01"), leftAt: null }, sessions, [1, 3], lastYear);
    // Kenaikan: riwayat XI ditutup 30 Juni 2027, kelas XII dimulai 1 Juli 2027 (kelas lain).
    const after = count({ joinedAt: d("2026-07-01"), leftAt: d("2027-06-30") }, sessions, [1, 3], lastYear);
    assert.deepEqual(after, before);
    assert.deepEqual([after.HADIR, after.ALPA, after.total], [2, 1, 3]);
  });
});
