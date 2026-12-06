import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { parseStudentCsv, type ImportClass } from "./student-import";

const X_RPL_1: ImportClass = { id: 1, name: "X RPL 1", defaultEntryYear: 2026 };
const X_RPL_2: ImportClass = { id: 2, name: "X RPL 2", defaultEntryYear: 2026 };
const XI_TKJ_2: ImportClass = { id: 3, name: "XI TKJ 2", defaultEntryYear: null };
const CLASSES = [X_RPL_1, X_RPL_2, XI_TKJ_2];

const ok = (text: string, classForAll?: ImportClass) => {
  const result = parseStudentCsv(text, { classForAll, classes: CLASSES });
  if (!result.ok) assert.fail(`tidak diharapkan gagal: ${result.fileError}`);
  return result;
};

describe("impor siswa per kelas (PU-14, I4-05)", () => {
  test("kelas dipilih di form: file cukup berisi nis dan nama", () => {
    const { rows, errors } = ok('nis,nama\n9024301,"Saputra, Andi"\n9024302,Bunga Citra\n', X_RPL_1);
    assert.deepEqual(errors, []);
    assert.deepEqual(rows, [
      {
        line: 2,
        nis: "9024301",
        nisn: null,
        name: "Saputra, Andi",
        gender: null,
        entryYear: 2026,
        classId: 1,
        className: "X RPL 1",
      },
      {
        line: 3,
        nis: "9024302",
        nisn: null,
        name: "Bunga Citra",
        gender: null,
        entryYear: 2026,
        classId: 1,
        className: "X RPL 1",
      },
    ]);
  });

  test("kolom kelas yang sama (tanpa peduli spasi dan huruf besar) atau kosong diterima, yang berbeda ditolak", () => {
    const { rows, errors } = ok("nis;nama;kelas\n9024301;Andi;x rpl1\n9024302;Bunga;\n9024303;Citra;X RPL 2\n", X_RPL_1);
    assert.deepEqual(
      rows.map((r) => [r.nis, r.className]),
      [
        ["9024301", "X RPL 1"],
        ["9024302", "X RPL 1"],
      ],
    );
    assert.deepEqual(errors, ["Baris 4: kelas X RPL 2 berbeda dengan kelas yang dipilih (X RPL 1)."]);
  });

  test("tanpa kelas di form: kolom kelas dicocokkan ke daftar kelas", () => {
    const { rows, errors } = ok(
      "﻿nis,nama,kelas\n9024301,Andi,x  rpl 1\n9024302,Bunga,XI TKJ 2\n9024303,Citra,\n9024304,Dewi,XI RPL 9\n",
    );
    assert.deepEqual(
      rows.map((r) => [r.classId, r.className, r.entryYear]),
      [
        [1, "X RPL 1", 2026],
        [3, "XI TKJ 2", null],
      ],
    );
    assert.deepEqual(errors, [
      "Baris 4: Kelas wajib diisi.",
      'Baris 5: kelas "XI RPL 9" tidak ada. Kelas yang tersedia: X RPL 1, X RPL 2, XI TKJ 2.',
    ]);
  });

  test("kolom opsional nisn, jk, dan angkatan", () => {
    const { rows, errors } = ok(
      "nis,nama,nisn,jk,angkatan\n9024301,Andi,0081234567,Laki-laki,2025\n9024302,Bunga,,p,\n9024303,Citra,123,X,\n",
      X_RPL_1,
    );
    assert.deepEqual(
      rows.map((r) => [r.nisn, r.gender, r.entryYear]),
      [
        ["0081234567", "L", 2025],
        [null, "P", 2026],
      ],
    );
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^Baris 4: NISN harus 10 digit angka\./);
    assert.match(errors[0], /Pilih L atau P\./);
  });

  test("tanpa kelas di form dan tanpa kolom kelas: file ditolak", () => {
    assert.deepEqual(parseStudentCsv("nis,nama\n9024301,Andi\n", { classes: CLASSES }), {
      ok: false,
      fileError: "File tidak punya kolom kelas. Pilih kelas di atas, atau tambahkan kolom kelas di file.",
    });
  });

  test("judul kolom salah atau file kosong ditolak", () => {
    assert.deepEqual(parseStudentCsv("nama,kelas\nA,B\n", { classes: CLASSES }), {
      ok: false,
      fileError: "Baris pertama harus berisi judul kolom: nis, nama, kelas.",
    });
    assert.deepEqual(parseStudentCsv("nama\nA\n", { classForAll: X_RPL_1, classes: CLASSES }), {
      ok: false,
      fileError: "Baris pertama harus berisi judul kolom: nis, nama.",
    });
    assert.deepEqual(parseStudentCsv("nis,nama\n", { classForAll: X_RPL_1, classes: CLASSES }), {
      ok: false,
      fileError: "File tidak berisi data siswa.",
    });
  });

  test("NIS salah format, NIS kembar, dan NISN kembar dilaporkan dengan nomor baris", () => {
    const { rows, errors } = ok(
      "nis,nama,nisn\n9024201,Andi,0081234567\nxx,B,\n9024201,Dobel,\n9024205,Eka,0081234567\n",
      X_RPL_1,
    );
    assert.equal(rows.length, 1);
    assert.equal(errors.length, 3);
    assert.match(errors[0], /^Baris 3: NIS hanya berisi angka/);
    assert.equal(errors[1], "Baris 4: NIS 9024201 sama dengan baris 2.");
    assert.equal(errors[2], "Baris 5: NISN 0081234567 sama dengan baris 2.");
  });
});
