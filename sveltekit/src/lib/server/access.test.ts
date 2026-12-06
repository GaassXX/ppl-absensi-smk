import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { pathRedirect, roleRedirect } from "./access";

const admin = { role: "ADMIN", mustChangePassword: false } as const;
const student = { role: "STUDENT", mustChangePassword: false } as const;
const newStudent = { role: "STUDENT", mustChangePassword: true } as const;

describe("pathRedirect (pengganti proxy.ts)", () => {
  test("tanpa login: halaman terlindungi ke /login (A-01/A-02)", () => {
    for (const path of ["/", "/admin", "/admin/siswa", "/guru", "/siswa", "/orang-tua", "/bk", "/akun"]) {
      assert.equal(pathRedirect(path, null), "/login", path);
    }
  });
  test("tanpa login: /login dan alamat lain tetap terbuka", () => {
    assert.equal(pathRedirect("/login", null), null);
    assert.equal(pathRedirect("/logout", null), null);
  });
  test("/ ke beranda peran (A-06)", () => assert.equal(pathRedirect("/", admin), "/admin"));
  test("peran lain ke berandanya sendiri (A-03..05)", () => {
    assert.equal(pathRedirect("/admin/siswa/baru", student), "/siswa");
    assert.equal(pathRedirect("/guru", admin), "/admin");
  });
  test("awalan yang mirip bukan halaman peran", () => assert.equal(pathRedirect("/adminx", student), null));
  test("halaman sendiri terbuka", () => assert.equal(pathRedirect("/siswa/riwayat", student), null));
  test("/akun terbuka untuk semua peran", () => {
    assert.equal(pathRedirect("/akun", admin), null);
    assert.equal(pathRedirect("/akun", newStudent), null);
  });
  test("wajib ganti password: / dan halaman peran ke /akun (PU-14)", () => {
    assert.equal(pathRedirect("/", newStudent), "/akun");
    assert.equal(pathRedirect("/siswa", newStudent), "/akun");
  });
});

describe("roleRedirect (requireRole)", () => {
  test("belum login", () => assert.equal(roleRedirect(null, ["ADMIN"]), "/login"));
  test("wajib ganti password didahulukan dari peran", () => assert.equal(roleRedirect(newStudent, ["ADMIN"]), "/akun"));
  test("peran lain", () => assert.equal(roleRedirect(student, ["ADMIN", "COUNSELOR"]), "/siswa"));
  test("salah satu peran cocok", () => assert.equal(roleRedirect(admin, ["ADMIN", "COUNSELOR"]), null));
});
