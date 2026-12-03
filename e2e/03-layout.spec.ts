// Layout dan navigasi di layar desktop (S1-03).
import { expect, test } from "@playwright/test";
import { db, loginAdmin, today } from "./helpers";

test.describe("Layout admin (desktop)", () => {
  test("N-01/N-02 sidebar berisi menu dan menandai menu aktif", async ({ page }) => {
    await loginAdmin(page);
    const nav = page.getByRole("navigation", { name: "Navigasi utama" }).first();
    for (const label of ["Dashboard", "Siswa", "Guru", "Orang Tua", "Jadwal", "Lokasi Sekolah"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");

    await nav.getByRole("link", { name: "Jadwal" }).click();
    await expect(page).toHaveURL("/admin/jadwal");
    await expect(page.getByRole("heading", { name: "Jadwal Pelajaran" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Jadwal" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current", "page");
  });

  test("N-04 angka di dashboard sesuai database", async ({ page }) => {
    // Siswa dihitung dari status sekolah (I4-05), jadwal hanya yang aktif di semester berjalan (I4-07).
    const [counts] = await db<Record<string, string>>(
      `SELECT
        (SELECT count(*) FROM students WHERE status = 'AKTIF') AS students,
        (SELECT count(*) FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.is_active) AS teachers,
        (SELECT count(*) FROM schedules j JOIN semesters s ON s.id = j.semester_id
         WHERE j.is_active AND s.start_date <= $1::date AND s.end_date >= $1::date) AS schedules,
        (SELECT count(*) FROM school_locations WHERE is_active) AS locations`,
      [today()],
    );
    await loginAdmin(page);
    const cards = [
      ["Siswa aktif", counts.students],
      ["Guru aktif", counts.teachers],
      ["Jadwal semester ini", counts.schedules],
      ["Lokasi aktif", counts.locations],
    ];
    for (const [label, value] of cards) {
      await expect(page.getByRole("link", { name: new RegExp(`${label}\\s*${value}`) })).toBeVisible();
    }
  });

  test("N-06 kartu dashboard membuka halaman data", async ({ page }) => {
    await loginAdmin(page);
    await page.getByRole("link", { name: /Guru aktif/ }).click();
    await expect(page).toHaveURL("/admin/guru");
  });
});
