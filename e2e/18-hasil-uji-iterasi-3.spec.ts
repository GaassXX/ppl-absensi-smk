// Iterasi 3 dari hasil uji (docs/arsip/perbaikan-hasil-uji.md): PU-12 sampai PU-15.
import { expect, test, type Page } from "@playwright/test";
import {
  db,
  ensureClass,
  ensureStudent,
  ensureSubject,
  field,
  jakartaNow,
  login,
  loginAdmin,
  logout,
  setScheduleTime,
} from "./helpers";

/** Siswa uji dengan password sama dengan akun seed. Aman dipanggil berulang kali. */
async function createStudent(nis: string, name: string, className = "XII E2E AKUN") {
  await ensureStudent(nis, name, await ensureClass(className));
}

async function changePassword(page: Page, current: string, next: string, confirm = next) {
  await field(page, "Password lama").fill(current);
  await field(page, "Password baru").fill(next);
  await field(page, "Ulangi password baru").fill(confirm);
  await page.getByRole("button", { name: "Ganti password" }).click();
}

async function expectTime(page: Page, label: "Jam mulai" | "Jam selesai", hhmm: string) {
  const [hour, minute] = hhmm.split(":");
  await expect(field(page, `${label}, jam`)).toHaveValue(hour);
  await expect(field(page, `${label}, menit`)).toHaveValue(minute);
}

const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

test.describe("PU-12 ganti password sendiri", () => {
  test("siswa mengganti password; password lama salah ditolak tanpa mengosongkan isian lain", async ({ page }) => {
    await createStudent("9930001", "Siswa Ganti Password");
    await login(page, "9930001", undefined, "/siswa");
    await page.getByRole("link", { name: /Profil saya/ }).click();
    await expect(page).toHaveURL("/akun");
    await expect(page.getByRole("heading", { name: "Profil Saya" })).toBeVisible();
    const details = page.getByTestId("profile-details");
    // Nama kelas tidak dicek: siswa uji ini juga dipakai file 13 di kelas lain, tergantung urutan tes.
    await expect(details).toContainText("NIS 9930001");

    await changePassword(page, "bukan-password-lama", "rahasia-baru-1");
    await expect(page.locator("#currentPassword-error")).toHaveText("Password lama salah.");
    await expect(field(page, "Password baru")).toHaveValue("rahasia-baru-1");
    await expect(field(page, "Ulangi password baru")).toHaveValue("rahasia-baru-1");

    await field(page, "Password lama").fill("password123");
    await page.getByRole("button", { name: "Ganti password" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Password berhasil diganti." })).toBeVisible();
    await expect(field(page, "Password baru")).toHaveValue("");

    const [audit] = await db<{ n: number }>(
      `SELECT count(*)::int AS n FROM audit_logs a JOIN users u ON u.id = a.user_id
       WHERE u.username = '9930001' AND a.action = 'PASSWORD_CHANGED'`,
    );
    expect(audit.n).toBe(1);

    await logout(page);
    await login(page, "9930001", "password123");
    await expect(page.getByText("Username atau password salah.")).toBeVisible();
    await login(page, "9930001", "rahasia-baru-1", "/siswa");
  });

  test("halaman akun butuh login dan memakai layout peran pengguna", async ({ page }) => {
    await page.goto("/akun");
    await expect(page).toHaveURL("/login");

    await loginAdmin(page);
    await page.getByRole("link", { name: /Profil saya/ }).click();
    await expect(page).toHaveURL("/akun");
    await expect(page.getByRole("link", { name: /Profil saya/ })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: "Dashboard" }).filter({ visible: true }).first()).toBeVisible();
  });

  test("profil menampilkan data sesuai peran", async ({ page }) => {
    await login(page, "guru1", undefined, "/guru");
    await page.getByRole("link", { name: /Profil saya/ }).click();
    await expect(page.getByTestId("profile-details")).toContainText("NIP 198501012010011001");
    await logout(page);

    await login(page, "ortu1", undefined, "/orang-tua");
    await page.getByRole("link", { name: /Profil saya/ }).click();
    await expect(page.getByTestId("profile-details")).toContainText("Rizky Wijaya");
    // Header tidak lagi punya tombol Ganti password terpisah.
    await expect(page.locator("header").getByRole("link", { name: "Ganti password" })).toHaveCount(0);
  });
});

test.describe("PU-14 impor siswa per kelas", () => {
  test("tombol Unduh template CSV memberi file berisi judul kolom", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/siswa/impor");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Unduh template CSV" }).click();
    expect((await download).suggestedFilename()).toBe("template-impor-siswa.csv");

    const single = await page.request.get("/admin/siswa/impor/template");
    // I4-05: kolom nisn dan jk (L/P) boleh dikosongkan.
    expect((await single.text()).replace(/^\uFEFF/, "").trim()).toBe("nis,nama,nisn,jk");
    const multi = await page.request.get("/admin/siswa/impor/template?kolom=kelas");
    expect((await multi.text()).replace(/^\uFEFF/, "").trim()).toBe("nis,nama,kelas,nisn,jk");
  });

  test("impor satu kelas dengan pratinjau, lalu siswa wajib ganti password saat login pertama", async ({ page }) => {
    const CLASS = "X E2E IMPOR";
    // I4-05: kelas tujuan impor dipilih dari kelas yang sudah ada.
    await ensureClass(CLASS, { grade: 10 });
    await loginAdmin(page);
    await page.goto(`/admin/siswa?kelas=${encodeURIComponent("XI RPL 2")}`);
    await page.getByRole("link", { name: "Impor CSV" }).click();
    // Halaman daftar siswa juga punya filter berlabel "Kelas", jadi tunggu sampai pindah halaman.
    await expect(page).toHaveURL(/\/admin\/siswa\/impor\?kelas=\d+$/);
    await expect(field(page, "Kelas").locator("option:checked")).toHaveText("XI RPL 2");
    await field(page, "Kelas").selectOption({ label: CLASS });

    // Kolom kelas di file yang berbeda dengan kelas yang dipilih: terlihat di pratinjau dan ditolak server.
    await field(page, "File CSV").setInputFiles({
      name: "salah.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("nis,nama,kelas\n99310001,Impor Satu,X RPL 9\n"),
    });
    const preview = page.getByTestId("import-preview");
    await expect(preview).toContainText(`Baris 2: kelas X RPL 9 berbeda dengan kelas yang dipilih (${CLASS}).`);
    await page.getByRole("button", { name: "Impor siswa" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Impor dibatalkan" })).toContainText(
      "berbeda dengan kelas yang dipilih",
    );

    await field(page, "File CSV").setInputFiles({
      name: "siswa.csv",
      mimeType: "text/csv",
      buffer: Buffer.from('nis,nama\n99310001,Impor Satu\n99310002,"Impor, Dua"\n'),
    });
    await expect(preview).toContainText(`Pratinjau: 2 siswa ke kelas ${CLASS}`);
    await expect(preview.getByRole("row", { name: /99310002/ })).toContainText("Impor, Dua");
    await page.getByRole("button", { name: "Impor 2 siswa" }).click();
    await expect(page).toHaveURL(/\/admin\/siswa\?kelas=X(%20|\+)E2E(%20|\+)IMPOR$/);
    await expect(page.getByRole("row", { name: /99310001/ })).toContainText("Password awal");

    const rows = await db<{ nis: string; class_name: string; must_change_password: boolean }>(
      `SELECT s.nis, c.name AS class_name, u.must_change_password FROM students s JOIN users u ON u.id = s.user_id
       JOIN class_enrollments e ON e.student_id = s.id AND e.left_at IS NULL JOIN classes c ON c.id = e.class_id
       WHERE s.nis IN ('99310001', '99310002') ORDER BY s.nis`,
    );
    expect(rows).toEqual([
      { nis: "99310001", class_name: CLASS, must_change_password: true },
      { nis: "99310002", class_name: CLASS, must_change_password: true },
    ]);

    // Login pertama dengan password = NIS: halaman lain tertutup sampai password diganti.
    await logout(page);
    await login(page, "99310001", "99310001", "/akun");
    await expect(page.getByTestId("must-change-password")).toBeVisible();
    await expect(page.getByRole("navigation").filter({ visible: true })).toHaveCount(0);
    await page.goto("/siswa/riwayat");
    await expect(page).toHaveURL("/akun");

    await changePassword(page, "99310001", "99310001");
    await expect(page.locator("#newPassword-error")).toHaveText("Password baru harus berbeda dari password lama.");
    await changePassword(page, "99310001", "rahasia-impor-1");
    await expect(page).toHaveURL("/siswa");
    const [user] = await db<{ must_change_password: boolean }>(
      "SELECT must_change_password FROM users WHERE username = '99310001'",
    );
    expect(user.must_change_password).toBe(false);

    await logout(page);
    await login(page, "99310001", "rahasia-impor-1", "/siswa");
  });
});

test.describe("PU-13 input jam jadwal", () => {
  const SUBJECT = "E2E Jam Pelajaran";

  test("tombol JP mengisi jam selesai sesuai lama 1 JP di Pengaturan", async ({ page }) => {
    await ensureClass("XII E2E JADWAL");
    await ensureSubject(SUBJECT);
    await loginAdmin(page);
    await page.goto("/admin/pengaturan");
    await field(page, "Lama 1 jam pelajaran (menit)").fill("40");
    await page.getByRole("button", { name: "Simpan jam pelajaran" }).click();
    await expect(page.getByText("Lama jam pelajaran disimpan.")).toBeVisible();

    try {
      await page.goto("/admin/jadwal/baru");
      await expect(page.getByRole("button", { name: "2 JP" })).toBeDisabled();
      await field(page, "Jam mulai, jam").selectOption("07");
      await expectTime(page, "Jam mulai", "07:00");
      await page.getByRole("button", { name: "2 JP" }).click();
      await expectTime(page, "Jam selesai", "08:20");
      await expect(page.getByRole("button", { name: "2 JP" })).toHaveAttribute("aria-pressed", "true");

      // Jam mulai digeser: lama pelajaran tetap 2 JP.
      await setScheduleTime(page, "Jam mulai", "08:00");
      await expectTime(page, "Jam selesai", "09:20");

      await field(page, "Kelas").selectOption({ label: "XII E2E JADWAL" });
      await field(page, "Mata pelajaran").selectOption({ label: SUBJECT });
      await field(page, "Guru").selectOption({ label: "Siti Rahmawati (199002022015022002)" });
      await field(page, "Hari").selectOption({ label: "Minggu" });
      await page.getByRole("button", { name: "Tambah jadwal" }).click();
      await expect(page).toHaveURL(/\/admin\/jadwal\?semester=\d+&kelas=XII(%20|\+)E2E(%20|\+)JADWAL$/);
      await expect(page.getByRole("row", { name: new RegExp(SUBJECT) })).toContainText("08:00-09:20");

      // Jadwal lama dengan menit bukan kelipatan 5 tetap terbaca di form ubah.
      await db("UPDATE schedules SET start_time = '08:07' WHERE subject_id = (SELECT id FROM subjects WHERE name = $1)", [
        SUBJECT,
      ]);
      await page.reload();
      await page
        .getByRole("row", { name: new RegExp(SUBJECT) })
        .getByRole("link", { name: "Ubah" })
        .click();
      await expectTime(page, "Jam mulai", "08:07");
      await expectTime(page, "Jam selesai", "09:20");
    } finally {
      await db("DELETE FROM app_settings WHERE key = 'lesson'");
      await db("DELETE FROM schedules WHERE subject_id = (SELECT id FROM subjects WHERE name = $1)", [SUBJECT]);
    }
  });
});

test.describe("PU-15 dispensasi dari Admin TU terlihat oleh wali kelas", () => {
  const REASON = "E2E Lomba Debat";

  test("wali kelas melihat dispensasi kelasnya beserta nama pembuatnya", async ({ page }) => {
    const date = addDays(jakartaNow().date, 10);
    // D-01 revisi: selain wali kelas, hanya Admin TU yang bisa membuat dispensasi.
    await loginAdmin(page);
    await page.goto(`/admin/dispensasi?kelas=${encodeURIComponent("XI RPL 1")}`);
    await page.getByLabel(/Putri Ayu/).check();
    await field(page, "Dari tanggal").fill(date);
    await field(page, "Sampai tanggal").fill(date);
    await field(page, "Kegiatan").fill(REASON);
    await page.getByRole("button", { name: "Simpan dispensasi" }).click();
    await expect(page.getByText("Dispensasi dibuat untuk 1 siswa.")).toBeVisible();

    try {
      await logout(page);
      await login(page, "guru1", undefined, "/guru");
      await page.goto("/guru/dispensasi");
      const classList = page.getByTestId("class-dispensations").filter({ visible: true });
      await expect(classList).toContainText("Dispensasi siswa kelas XI RPL 1");
      const row = classList.getByRole("row", { name: new RegExp(REASON) });
      await expect(row).toContainText("Putri Ayu");
      await expect(row).toContainText("Dibuat oleh Admin TU");
      // Hanya pembuat atau Admin TU yang bisa membatalkan.
      await expect(row.getByRole("button", { name: "Batalkan" })).toHaveCount(0);
    } finally {
      await db("DELETE FROM leave_requests WHERE reason = $1", [REASON]);
    }
  });
});
