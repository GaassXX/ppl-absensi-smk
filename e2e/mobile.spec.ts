// Tampilan di layar HP (S1-03, NFR-01). Dijalankan oleh project "mobile" (Pixel 7).
import { expect, test, type Page } from "@playwright/test";
import { login } from "./helpers";

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "halaman tidak boleh bisa digeser ke samping").toBeLessThanOrEqual(1);
}

test("N-03 admin di HP: sidebar disembunyikan, menu dibuka dari tombol Menu", async ({ page }) => {
  await login(page, "admin", undefined, "/admin");
  await expect(page.locator("aside")).toBeHidden();
  await page.locator("header").getByRole("button", { name: "Menu" }).click();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  await expect(drawer.getByText("Data Sekolah")).toBeVisible();
  await drawer.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Siswa" }).click();
  await expect(page).toHaveURL("/admin/siswa");
  await expect(drawer).toBeHidden();
  await expectNoHorizontalScroll(page);

  // Laci bisa ditutup tanpa memilih menu.
  await page.locator("header").getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Tutup menu" }).click();
  await expect(drawer).toBeHidden();
});

test("Guru BK di HP: menu pendek tetap tampil di header", async ({ page }) => {
  await login(page, "bk1", undefined, "/bk");
  const topNav = page.locator("header").getByRole("navigation", { name: "Navigasi utama" });
  await expect(topNav.getByRole("link", { name: "Rekap Kelas" })).toBeVisible();
  await expect(page.locator("header").getByRole("button", { name: "Menu" })).toHaveCount(0);
});

for (const { username, path, name } of [
  { username: "guru1", path: "/guru", name: "Budi Santoso" },
  { username: "2024001", path: "/siswa", name: "Rizky Wijaya" },
  { username: "ortu1", path: "/orang-tua", name: "Ahmad Wijaya" },
]) {
  test(`N-05 ${username} di HP: header berisi nama dan tombol keluar`, async ({ page }) => {
    await login(page, username, undefined, path);
    const header = page.locator("header");
    await expect(header.getByText(name)).toBeVisible();
    await expect(header.getByRole("button", { name: "Keluar" })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

test("form tambah siswa bisa dipakai di HP", async ({ page }) => {
  await login(page, "admin", undefined, "/admin");
  await page.goto("/admin/siswa/baru");
  await expect(page.getByLabel("NIS", { exact: true })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("siswa di HP: navigasi bawah berisi Beranda, Absen, Riwayat, Izin", async ({ page }) => {
  await login(page, "2024001", undefined, "/siswa");
  const bottomNav = page.getByRole("navigation", { name: "Navigasi utama" }).filter({ visible: true });
  for (const label of ["Beranda", "Absen", "Riwayat", "Izin"]) {
    await expect(bottomNav.getByRole("link", { name: label })).toBeVisible();
  }
  await bottomNav.getByRole("link", { name: "Absen" }).click();
  await expect(page).toHaveURL("/siswa/absen");
  await expect(page.getByRole("heading", { name: "Absen" })).toBeVisible();
  await expectNoHorizontalScroll(page);

  await bottomNav.getByRole("link", { name: "Izin" }).click();
  await expect(page.getByRole("button", { name: "Kirim pengajuan" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("guru di HP: halaman beranda dan riwayat sesi", async ({ page }) => {
  await login(page, "guru1", undefined, "/guru");
  await expect(page.getByRole("heading", { name: "Jadwal hari ini" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.getByRole("link", { name: "Riwayat Sesi" }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { name: "Riwayat sesi" })).toBeVisible();
});
