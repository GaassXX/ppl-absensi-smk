import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { isCheckViolation, isExclusionViolation, isUniqueViolation } from "./db-errors";

/** Bentuk error dari driver `pg` (DatabaseError): pesan, kode SQLSTATE, dan nama aturan. */
function pgError(code: string, constraint?: string) {
  return Object.assign(new Error("pelanggaran aturan database"), { code, constraint });
}

/** Bentuk error yang sampai ke kode aplikasi: error `pg` dibungkus Drizzle. */
function drizzleError(code: string, constraint?: string) {
  return new DrizzleQueryError("insert into ...", [], pgError(code, constraint));
}

describe("isUniqueViolation (23505)", () => {
  test("error pg langsung", () => assert.equal(isUniqueViolation(pgError("23505")), true));
  test("error pg dibungkus Drizzle", () => assert.equal(isUniqueViolation(drizzleError("23505")), true));
  test("nama aturan cocok", () =>
    assert.equal(isUniqueViolation(drizzleError("23505", "users_username_key"), "users_username_key"), true));
  test("nama aturan lain", () =>
    assert.equal(isUniqueViolation(drizzleError("23505", "students_nis_key"), "users_username_key"), false));
  test("kode lain", () => assert.equal(isUniqueViolation(drizzleError("23503")), false));
  test("kode Prisma tidak dikenali", () => assert.equal(isUniqueViolation({ code: "P2002" }), false));
});

describe("isExclusionViolation (23P01)", () => {
  test("riwayat kelas tumpang tindih", () =>
    assert.equal(isExclusionViolation(drizzleError("23P01", "class_enrollments_no_overlap")), true));
  test("unique bukan EXCLUDE", () => assert.equal(isExclusionViolation(drizzleError("23505")), false));
});

describe("isCheckViolation (23514)", () => {
  test("CHECK dilanggar", () =>
    assert.equal(isCheckViolation(drizzleError("23514", "semesters_date_range_check"), "semesters_date_range_check"), true));
  test("EXCLUDE bukan CHECK", () => assert.equal(isCheckViolation(drizzleError("23P01")), false));
});

describe("bukan error database", () => {
  for (const [name, value] of [
    ["Error biasa", new Error("koneksi putus")],
    ["null", null],
    ["undefined", undefined],
    ["teks", "23505"],
    ["kode berupa angka", { code: 23505 }],
    ["Error dengan cause bukan error database", new Error("gagal", { cause: "23505" })],
  ] as const) {
    test(name, () => {
      assert.equal(isUniqueViolation(value), false);
      assert.equal(isExclusionViolation(value), false);
      assert.equal(isCheckViolation(value), false);
    });
  }
});
