import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { normalizeClassName, parseStudentCsv } from "./student-import";

const ok = (text: string, classForAll?: string) => {
  const result = parseStudentCsv(text, classForAll);
  if (!result.ok) assert.fail(`tidak diharapkan gagal: ${result.fileError}`);
  return result;
};

describe("impor siswa per kelas (PU-14)", () => {
  test("kelas dipilih di form: file cukup berisi nis dan nama", () => {
    const { rows, errors } = ok("nis,nama\n9024301,\"Saputra, Andi\"\n9024302,Bunga Citra\n", "X RPL 1");
    assert.deepEqual(errors, []);
    assert.deepEqual(rows, [
      { line: 2, nis: "9024301", name: "Saputra, Andi", className: "X RPL 1" },
      { line: 3, nis: "9024302", name: "Bunga Citra", className: "X RPL 1" },
    ]);
  });

  test("kolom kelas yang sama atau kosong diterima, yang berbeda ditolak per baris", () => {
    const { rows, errors } = ok("nis;nama;kelas\n9024301;Andi;x rpl 1\n9024302;Bunga;\n9024303;Citra;X RPL 2\n", "X RPL 1");
    assert.deepEqual(
      rows.map((r) => [r.nis, r.className]),
      [
        ["9024301", "X RPL 1"],
        ["9024302", "X RPL 1"],
      ],
    );
    assert.deepEqual(errors, ["Baris 4: kelas X RPL 2 berbeda dengan kelas yang dipilih (X RPL 1)."]);
  });

  test("tanpa kelas di form: kolom kelas wajib dan dipakai per baris", () => {
    const { rows, errors } = ok("\uFEFFnis,nama,kelas\n9024301,Andi,x  rpl 1\n9024302,Bunga,XI TKJ 2\n9024303,Citra,\n");
    assert.deepEqual(
      rows.map((r) => r.className),
      ["X RPL 1", "XI TKJ 2"],
    );
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^Baris 4: Kelas wajib diisi\./);
  });

  test("tanpa kelas di form dan tanpa kolom kelas: file ditolak", () => {
    assert.deepEqual(parseStudentCsv("nis,nama\n9024301,Andi\n"), {
      ok: false,
      fileError: "File tidak punya kolom kelas. Pilih kelas di atas, atau tambahkan kolom kelas di file.",
    });
  });

  test("judul kolom salah atau file kosong ditolak", () => {
    assert.deepEqual(parseStudentCsv("nama,kelas\nA,B\n"), {
      ok: false,
      fileError: "Baris pertama harus berisi judul kolom: nis, nama, kelas.",
    });
    assert.deepEqual(parseStudentCsv("nama\nA\n", "X RPL 1"), { ok: false, fileError: "Baris pertama harus berisi judul kolom: nis, nama." });
    assert.deepEqual(parseStudentCsv("nis,nama\n", "X RPL 1"), { ok: false, fileError: "File tidak berisi data siswa." });
  });

  test("NIS salah format dan NIS kembar dilaporkan dengan nomor baris", () => {
    const { rows, errors } = ok("nis,nama\n9024201,Andi\nxx,B\n9024201,Dobel\n", "X RPL 1");
    assert.equal(rows.length, 1);
    assert.equal(errors.length, 2);
    assert.match(errors[0], /^Baris 3: NIS hanya berisi angka/);
    assert.equal(errors[1], "Baris 4: NIS 9024201 sama dengan baris 2.");
  });

  test("nama kelas diseragamkan seperti form siswa", () => {
    assert.equal(normalizeClassName("  xi   rpl 1 "), "XI RPL 1");
    assert.equal(normalizeClassName("XI/RPL"), null);
  });
});
