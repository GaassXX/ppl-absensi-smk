import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { changePasswordSchema } from "./account";

const errorsOf = (input: Record<string, string>, username = "2024001") => {
  const parsed = changePasswordSchema(username).safeParse(input);
  return parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
};

describe("ganti password (PU-12)", () => {
  test("isian benar diterima", () => {
    assert.deepEqual(errorsOf({ currentPassword: "2024001", newPassword: "rahasia-baru", confirmPassword: "rahasia-baru" }), {});
  });

  test("password baru minimal 8 karakter, sama dengan form admin", () => {
    assert.deepEqual(errorsOf({ currentPassword: "lama", newPassword: "pendek", confirmPassword: "pendek" }).newPassword, [
      "Password minimal 8 karakter.",
    ]);
  });

  test("password baru tidak boleh sama dengan password lama", () => {
    assert.deepEqual(
      errorsOf({ currentPassword: "password123", newPassword: "password123", confirmPassword: "password123" }).newPassword,
      ["Password baru harus berbeda dari password lama."],
    );
  });

  test("password baru tidak boleh sama dengan username/NIS", () => {
    assert.deepEqual(
      errorsOf({ currentPassword: "x", newPassword: "20240015", confirmPassword: "20240015" }, "20240015").newPassword,
      ["Password tidak boleh sama dengan username atau NIS."],
    );
    assert.deepEqual(
      errorsOf({ currentPassword: "x", newPassword: "Guru.Satu", confirmPassword: "Guru.Satu" }, "guru.satu").newPassword,
      ["Password tidak boleh sama dengan username atau NIS."],
    );
  });

  test("ulangi password harus sama", () => {
    const errors = errorsOf({ currentPassword: "lama", newPassword: "rahasia-baru", confirmPassword: "rahasia-bar" });
    assert.deepEqual(errors.confirmPassword, ["Ulangi password baru dengan isian yang sama."]);
    assert.equal(errors.newPassword, undefined);
  });

  test("password lama dan ulangi password wajib diisi", () => {
    const errors = errorsOf({ currentPassword: "", newPassword: "rahasia-baru", confirmPassword: "" });
    assert.deepEqual(errors.currentPassword, ["Password lama wajib diisi."]);
    assert.ok(errors.confirmPassword);
  });
});
