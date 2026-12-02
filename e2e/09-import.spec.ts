// Impor siswa dari CSV (S1-11, PU-14). Password awal setiap siswa = NIS, wajib diganti saat login pertama.
import { expect, test, type Page } from "@playwright/test";
import { db, login, loginAdmin, logout, field } from "./helpers";

async function upload(page: Page, csv: string, { className, name = "siswa.csv" }: { className?: string; name?: string } = {}) {
  await page.goto("/admin/siswa/impor");
  if (className) await field(page, "Kelas").fill(className);
  await field(page, "File CSV").setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.getByRole("button", { name: /^Impor/ }).click();
}

const countStudents = async () => Number((await db<{ n: string }>("SELECT count(*) AS n FROM students"))[0].n);

test.describe("Impor CSV", () => {
  test.beforeEach(async ({ page }) => {
    await loginAdmin(page);
  });

  test("I-01 file dengan kesalahan dibatalkan seluruhnya", async ({ page }) => {
    const before = await countStudents();
    await upload(
      page,
      "nis;nama;kelas\n9024201;Andi Saputra;X RPL 1\nxx;B;X RPL 1\n9024201;Dobel;X RPL 1\n2024001;Siswa Lama;X RPL 1\n",
    );
    const alert = page.getByRole("alert").filter({ hasText: "Impor dibatalkan" });
    await expect(alert).toContainText("Impor dibatalkan, tidak ada data yang disimpan.");
    await expect(alert).toContainText("Baris 3:");
    await expect(alert).toContainText("Baris 4: NIS 9024201 sama dengan baris 2.");
    expect(await countStudents()).toBe(before);
  });

  test("I-02/I-03 file benar (BOM, kutip, koma di nama) berhasil, password awal = NIS", async ({ page }) => {
    await upload(page, '﻿nis,nama,kelas\n9024301,"Saputra, Andi",x rpl 1\n9024302,Bunga Citra,X RPL 1\n');
    await expect(page).toHaveURL(/\/admin\/siswa\?kelas=X(%20|\+)RPL(%20|\+)1$/);
    await expect(page.getByRole("row", { name: /9024301/ })).toContainText("Saputra, Andi");
    await expect(page.getByRole("row", { name: /9024301/ })).toContainText("X RPL 1");
    await expect(page.getByRole("row", { name: /9024301/ })).toContainText("Password awal");

    await logout(page);
    await login(page, "9024302", "9024302", "/akun");
  });

  test("I-04 judul kolom salah ditolak", async ({ page }) => {
    await upload(page, "nama,kelas\nA,B\n");
    await expect(page.getByText("Baris pertama harus berisi judul kolom: nis, nama, kelas.", { exact: true })).toBeVisible();
  });
});
