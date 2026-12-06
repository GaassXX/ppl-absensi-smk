// CRUD jadwal pelajaran (S1-06, I4-07). Seed: guru1 (Budi Santoso) mengajar XI RPL 1, Senin 07:00-08:30.
// Semester terisi semester berjalan; kelas dan mapel dipilih dari data master.
import { expect, test, type Page } from "@playwright/test";
import { db, ensureSubject, loginAdmin, field, scheduleTimeValue, setScheduleTime } from "./helpers";

async function fillSchedule(
  page: Page,
  v: { teacher: string; className: string; subject: string; day: string; start: string; end: string },
) {
  await field(page, "Kelas").selectOption({ label: v.className });
  await field(page, "Mata pelajaran").selectOption({ label: v.subject });
  await field(page, "Guru").selectOption({ label: v.teacher });
  await field(page, "Hari").selectOption({ label: v.day });
  await setScheduleTime(page, "Jam mulai", v.start);
  await setScheduleTime(page, "Jam selesai", v.end);
}

const BUDI = "Budi Santoso (198501012010011001)";
const SITI = "Siti Rahmawati (199002022015022002)";
/** Setelah simpan, admin dibawa ke jadwal kelas itu di semester yang sama. */
const LIST_XI_RPL_2 = /\/admin\/jadwal\?semester=\d+&kelas=XI(%20|\+)RPL(%20|\+)2$/;

test.describe("Jadwal pelajaran", () => {
  test.beforeAll(async () => {
    await ensureSubject("Uji E2E");
    await ensureSubject("Uji E2E Diubah");
  });

  test.beforeEach(async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/jadwal/baru");
  });

  test("J-01 jam selesai sebelum jam mulai ditolak", async ({ page }) => {
    await fillSchedule(page, {
      teacher: BUDI,
      className: "XI RPL 2",
      subject: "Matematika",
      day: "Senin",
      start: "09:00",
      end: "08:00",
    });
    await page.getByRole("button", { name: "Tambah jadwal" }).click();
    await expect(page.getByText("Jam selesai harus setelah jam mulai.")).toBeVisible();
    // Pilihan dropdown tetap tersimpan setelah gagal.
    await expect(field(page, "Hari")).toHaveValue("1");
    await expect(field(page, "Kelas").locator("option:checked")).toHaveText("XI RPL 2");
    await expect(field(page, "Mata pelajaran").locator("option:checked")).toHaveText("Matematika");
    await expect(field(page, "Semester").locator("option:checked")).toHaveText(
      /^Semester (Ganjil|Genap) \d{4}\/\d{4} \(berjalan\)$/,
    );
  });

  test("J-02 jadwal guru bentrok ditolak", async ({ page }) => {
    await fillSchedule(page, {
      teacher: BUDI,
      className: "XI RPL 2",
      subject: "Matematika",
      day: "Senin",
      start: "08:00",
      end: "09:00",
    });
    await page.getByRole("button", { name: "Tambah jadwal" }).click();
    await expect(page.getByText(/Bentrok dengan jadwal Budi Santoso/)).toBeVisible();
  });

  test("J-03 jadwal kelas bentrok ditolak", async ({ page }) => {
    await fillSchedule(page, {
      teacher: SITI,
      className: "XI RPL 1",
      subject: "Matematika",
      day: "Senin",
      start: "08:00",
      end: "09:00",
    });
    await page.getByRole("button", { name: "Tambah jadwal" }).click();
    await expect(page.getByText(/Kelas XI RPL 1 sudah ada pelajaran/)).toBeVisible();
  });

  test("J-04..06 tambah jadwal bersambung, ubah, lalu hapus", async ({ page }) => {
    await fillSchedule(page, {
      teacher: BUDI,
      className: "XI RPL 2",
      subject: "Uji E2E",
      day: "Senin",
      start: "08:30",
      end: "10:00",
    });
    await page.getByRole("button", { name: "Tambah jadwal" }).click();
    await expect(page).toHaveURL(LIST_XI_RPL_2);
    await expect(page.getByTestId("flash-message")).toContainText(
      "Jadwal Uji E2E XI RPL 2, Senin 08:30-10:00 (Budi Santoso) disimpan untuk Semester",
    );
    const row = page.getByRole("row", { name: /Uji E2E/ });
    await expect(row).toContainText("Senin");
    await expect(row).toContainText("08:30-10:00");

    await row.getByRole("link", { name: "Ubah" }).click();
    await expect(field(page, "Jam mulai, jam")).toHaveValue("08");
    expect(await scheduleTimeValue(page, "Jam mulai")).toBe("08:30");
    await field(page, "Mata pelajaran").selectOption({ label: "Uji E2E Diubah" });
    await page.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(page).toHaveURL(LIST_XI_RPL_2);
    await expect(page.getByRole("row", { name: /Uji E2E Diubah/ })).toBeVisible();

    // Jadwal yang belum pernah dipakai sesi boleh dihapus.
    await page
      .getByRole("row", { name: /Uji E2E Diubah/ })
      .getByRole("link", { name: "Ubah" })
      .click();
    await expect(page.getByText("Hapus atau nonaktifkan jadwal")).toBeVisible();
    await page.getByRole("button", { name: "Hapus jadwal" }).click();
    await expect(page.getByText("Hapus jadwal ini?")).toBeVisible();
    await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
    await expect(page).toHaveURL(LIST_XI_RPL_2);
    await expect(page.getByTestId("flash-message")).toContainText("Jadwal Uji E2E Diubah XI RPL 2, Senin 08:30-10:00 dihapus.");
    await expect(page.getByRole("row", { name: /Uji E2E Diubah/ })).toHaveCount(0);
  });

  test("J-07 guru nonaktif tidak muncul di pilihan", async ({ page }) => {
    await db("UPDATE users SET is_active = false WHERE username = 'guru2'");
    try {
      await page.reload();
      await expect(field(page, "Guru").locator("option", { hasText: "Siti Rahmawati" })).toHaveCount(0);
      await expect(field(page, "Guru").locator("option", { hasText: "Budi Santoso" })).toHaveCount(1);
    } finally {
      await db("UPDATE users SET is_active = true WHERE username = 'guru2'");
    }
  });
});
