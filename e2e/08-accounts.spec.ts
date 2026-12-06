// Nonaktifkan dan aktifkan akun (S1-10).
import { expect, test } from "@playwright/test";
import { db, ensureClass, ensureStudent, login, loginAdmin, logout } from "./helpers";

// Di daftar siswa, status sekolah (Aktif/Lulus/...) dipisah dari status akun login (I4-05).
const accounts = [
  { list: "/admin/siswa", row: /2024006/, username: "2024006", home: "/siswa", inactive: "Akun nonaktif" },
  { list: "/admin/guru", row: /guru2/, username: "guru2", home: "/guru", inactive: "Nonaktif" },
  { list: "/admin/orang-tua", row: /ortu2/, username: "ortu2", home: "/orang-tua", inactive: "Nonaktif" },
];

for (const a of accounts) {
  test(`X-01..04 nonaktifkan dan aktifkan akun ${a.username}`, async ({ page }) => {
    await loginAdmin(page);
    await page.goto(a.list);
    await page.getByRole("row", { name: a.row }).getByRole("link", { name: "Ubah" }).click();

    // X-01 konfirmasi bisa dibatalkan
    await page.getByRole("button", { name: "Nonaktifkan akun" }).click();
    await expect(page.getByText("Nonaktifkan akun ini?")).toBeVisible();
    await page.getByRole("button", { name: "Batal" }).click();
    await expect(page.getByText("Nonaktifkan akun ini?")).toHaveCount(0);

    // X-02 nonaktifkan
    await page.getByRole("button", { name: "Nonaktifkan akun" }).click();
    await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
    await expect(page.getByText("Akun dinonaktifkan. Pengguna tidak bisa login lagi.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Aktifkan kembali" })).toBeVisible();
    await page.goto(a.list);
    await expect(page.getByRole("row", { name: a.row })).toContainText(a.inactive);

    await logout(page);
    await login(page, a.username);
    await expect(page.getByText("Akun Anda dinonaktifkan. Hubungi Admin TU.")).toBeVisible();

    // X-03 aktifkan kembali
    await loginAdmin(page);
    await page.goto(a.list);
    await page.getByRole("row", { name: a.row }).getByRole("link", { name: "Ubah" }).click();
    await page.getByRole("button", { name: "Aktifkan kembali" }).click();
    await expect(page.getByText("Akun diaktifkan kembali.")).toBeVisible();

    await logout(page);
    await login(page, a.username, undefined, a.home);
  });
}

test("X-05 dashboard menghitung siswa berstatus Aktif, bukan akun yang bisa login", async ({ page }) => {
  // I4-05: "Siswa aktif" = status sekolah. Akun yang dinonaktifkan tetap siswa sekolah;
  // siswa yang keluar, pindah, atau lulus tidak dihitung lagi.
  const nis = "9950501";
  const studentId = await ensureStudent(nis, "Siswa Hitung X05", await ensureClass("X E2E Hitung", { grade: 10 }));
  await db("UPDATE students SET status = 'AKTIF' WHERE id = $1", [studentId]);
  await loginAdmin(page);
  const card = page.getByRole("link", { name: /Siswa aktif/ });
  const before = Number((await card.textContent())!.match(/\d+/)![0]);
  const expectCount = (n: number) => expect(page.getByRole("link", { name: new RegExp(`Siswa aktif\\s*${n}$`) })).toBeVisible();

  await page.goto(`/admin/siswa?q=${nis}`);
  await page
    .getByRole("row", { name: new RegExp(nis) })
    .getByRole("link", { name: "Ubah" })
    .click();
  await page.getByRole("button", { name: "Nonaktifkan akun" }).click();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(page.getByRole("button", { name: "Aktifkan kembali" })).toBeVisible();
  await page.goto("/admin");
  await expectCount(before);

  await db("UPDATE students SET status = 'KELUAR' WHERE id = $1", [studentId]);
  await page.reload();
  await expectCount(before - 1);
});
