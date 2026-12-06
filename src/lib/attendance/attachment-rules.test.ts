import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { attachmentKeepUntil, detectAttachmentType, formatBytes, sickSchoolDays } from "./attachment-rules";
import { weekdayOf } from "./report-rules";

describe("detectAttachmentType", () => {
  test("mengenali JPG, PNG, dan PDF dari isinya", () => {
    assert.deepEqual(detectAttachmentType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0])), { mime: "image/jpeg", ext: "jpg" });
    assert.deepEqual(detectAttachmentType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), {
      mime: "image/png",
      ext: "png",
    });
    assert.deepEqual(detectAttachmentType(new TextEncoder().encode("%PDF-1.7\n")), { mime: "application/pdf", ext: "pdf" });
  });

  test("menolak file lain walaupun namanya .jpg", () => {
    assert.equal(detectAttachmentType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
    assert.equal(detectAttachmentType(new TextEncoder().encode("GIF89a")), null);
    assert.equal(detectAttachmentType(new Uint8Array([0xff, 0xd8])), null);
    assert.equal(detectAttachmentType(new Uint8Array()), null);
  });
});

test("formatBytes", () => {
  assert.equal(formatBytes(350 * 1024), "350 KB");
  assert.equal(formatBytes(100), "1 KB");
  assert.equal(formatBytes(1.4 * 1024 * 1024), "1,4 MB");
});

describe("sickSchoolDays (contoh di docs/2-pekerjaan.md I4-16)", () => {
  // Senin 7 Desember 2026. Hari sekolah Senin sampai Jumat, kecuali tanggal libur.
  const holidays = new Set<string>();
  const isSchoolDay = (d: string) => weekdayOf(d) <= 5 && !holidays.has(d);

  test("Senin sampai Jumat: 5 hari", () => {
    assert.equal(sickSchoolDays({ from: "2026-12-07", to: "2026-12-11" }, [], isSchoolDay), 5);
  });

  test("Rabu sampai Selasa minggu depan: 5 hari, Sabtu dan Minggu tidak dihitung", () => {
    assert.equal(sickSchoolDays({ from: "2026-12-09", to: "2026-12-15" }, [], isSchoolDay), 5);
  });

  test("Senin sampai Kamis: 4 hari", () => {
    assert.equal(sickSchoolDays({ from: "2026-12-07", to: "2026-12-10" }, [], isSchoolDay), 4);
  });

  test("Senin sampai Rabu lalu diperpanjang Kamis sampai Jumat: 3 + 2 = 5", () => {
    assert.equal(
      sickSchoolDays({ from: "2026-12-10", to: "2026-12-11" }, [{ from: "2026-12-07", to: "2026-12-09" }], isSchoolDay),
      5,
    );
  });

  test("Jumat lalu diperpanjang Senin: bersambung", () => {
    assert.equal(
      sickSchoolDays({ from: "2026-12-14", to: "2026-12-14" }, [{ from: "2026-12-11", to: "2026-12-11" }], isSchoolDay),
      2,
    );
  });

  test("ada hari sekolah di antaranya: tidak bersambung", () => {
    // Sakit Senin sampai Selasa, masuk Rabu, sakit lagi Kamis sampai Jumat.
    assert.equal(
      sickSchoolDays({ from: "2026-12-10", to: "2026-12-11" }, [{ from: "2026-12-07", to: "2026-12-08" }], isSchoolDay),
      2,
    );
  });

  test("rantai tiga pengajuan, dan hari libur di tengah tidak memutus", () => {
    holidays.add("2026-12-10"); // Kamis libur
    try {
      const previous = [
        { from: "2026-12-07", to: "2026-12-08" },
        { from: "2026-12-09", to: "2026-12-09" },
      ];
      // Senin-Selasa, Rabu, lalu Jumat (Kamis libur): 2 + 1 + 1 = 4 hari sekolah.
      assert.equal(sickSchoolDays({ from: "2026-12-11", to: "2026-12-11" }, previous, isSchoolDay), 4);
    } finally {
      holidays.clear();
    }
  });

  test("pengajuan yang lebih baru tidak ikut dihitung untuk pengajuan yang lebih lama", () => {
    assert.equal(
      sickSchoolDays({ from: "2026-12-07", to: "2026-12-08" }, [{ from: "2026-12-09", to: "2026-12-11" }], isSchoolDay),
      2,
    );
  });
});

describe("attachmentKeepUntil", () => {
  const semesters = [
    { startDate: "2026-07-13", endDate: "2026-12-19" }, // Ganjil 2026/2027
    { startDate: "2027-01-04", endDate: "2027-06-19" }, // Genap 2026/2027
    { startDate: "2027-07-12", endDate: "2027-12-18" }, // Ganjil 2027/2028
  ];

  test("disimpan sampai satu semester berikutnya selesai", () => {
    assert.equal(attachmentKeepUntil("2026-10-05", semesters, 1), "2027-06-19");
    assert.equal(attachmentKeepUntil("2027-02-01", semesters, 1), "2027-12-18");
  });

  test("izin di libur antarsemester ikut semester sebelumnya", () => {
    assert.equal(attachmentKeepUntil("2026-12-28", semesters, 1), "2027-06-19");
  });

  test("bisa lebih dari satu semester", () => {
    assert.equal(attachmentKeepUntil("2026-10-05", semesters, 2), "2027-12-18");
  });

  test("semester tujuan belum dibuat, atau tanggal sebelum semester pertama: tetap disimpan", () => {
    assert.equal(attachmentKeepUntil("2027-08-01", semesters, 1), null);
    assert.equal(attachmentKeepUntil("2026-01-01", semesters, 1), null);
    assert.equal(attachmentKeepUntil("2026-10-05", [], 1), null);
  });
});
