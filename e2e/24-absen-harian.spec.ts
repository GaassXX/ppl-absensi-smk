// D-28 (permintaan 13 Desember 2026): absen harian wali kelas. Satu sesi per kelas per hari: absen pagi memakai absen
// masuk (terlambat setelah jam masuk + 5 menit), absen pulang memakai absen selesai (dibuka sekian menit sebelum jam
// pulang). Jam diatur Admin TU di Pengaturan; Admin TU juga bisa membuka absen harian sebagai cadangan. Rekap harian
// terpisah dari rekap per pelajaran.
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  SCHOOL,
  absenUrl,
  clearClassData,
  db,
  ensureClass,
  ensureStudent,
  jakartaNow,
  login,
  loginAdmin,
  setHomeroom,
  toHhmm,
  today,
  tooCloseToMidnight,
} from "./helpers";

test.skip(tooCloseToMidnight(), "Tes absen harian butuh jam masuk dan jam pulang di hari yang sama.");
test.describe.configure({ mode: "serial" });

const CLASS = "XII HARIAN A";
const BACKUP_CLASS = "XII HARIAN B";
const NIS = ["9924001", "9924002", "9924003"];
let classId: number;
let backupClassId: number;

async function student(browser: Browser, nis: string): Promise<Page> {
  const context = await browser.newContext({
    geolocation: { ...SCHOOL, accuracy: 10 },
    permissions: ["geolocation"],
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
  });
  const page = await context.newPage();
  await login(page, nis, undefined, "/siswa");
  return page;
}
const status = (page: Page) => page.getByTestId("attendance-status");
const dailySession = async () => {
  const [row] = await db<{ id: number; qr_token: string }>(
    "SELECT id, qr_token FROM attendance_sessions WHERE class_id = $1 AND session_date = $2::date",
    [classId, today()],
  );
  return row;
};
/** Menggeser jam masuk dan jam pulang yang sudah disalin ke sesi, relatif terhadap sekarang (menit). */
const shiftDailyHours = async (startOffset: number, endOffset: number) => {
  const { minutes } = jakartaNow();
  await db("UPDATE attendance_sessions SET start_time = $2::time, end_time = $3::time WHERE class_id = $1", [
    classId,
    toHhmm(Math.max(0, minutes + startOffset)),
    toHhmm(minutes + endOffset),
  ]);
};

test.beforeAll(async () => {
  classId = await ensureClass(CLASS);
  backupClassId = await ensureClass(BACKUP_CLASS, { section: 98 });
  await clearClassData(classId);
  await clearClassData(backupClassId);
  await setHomeroom(classId, "guru2");
  await setHomeroom(backupClassId, "guru1");
  for (const [i, nis] of NIS.entries()) await ensureStudent(nis, `Siswa Harian ${i + 1}`, classId);
});

test.afterAll(async () => {
  await db("DELETE FROM app_settings WHERE key = 'daily'");
  await clearClassData(classId);
  await clearClassData(backupClassId);
});

test("H-01 Admin TU mengatur jam masuk dan jam pulang di Pengaturan", async ({ page }) => {
  const { minutes } = jakartaNow();
  const start = toHhmm(minutes - 2);
  const end = toHhmm(minutes + 60);
  await loginAdmin(page);
  await page.goto("/admin/pengaturan");
  await page.getByLabel("Jam masuk", { exact: true }).fill(start);
  await page.getByLabel("Jam pulang", { exact: true }).fill(end);
  await page.getByLabel(/Absen pulang dibuka/).fill("15");
  await page.getByRole("button", { name: "Simpan jam absen harian" }).click();
  await expect(page.getByText("Jam absen harian disimpan.")).toBeVisible();
  // Contoh aturan: terlambat setelah jam masuk + 5 menit.
  await expect(page.getByTestId("daily-example")).toContainText(`terlambat setelah ${toHhmm(minutes + 3)}`);

  // Jam pulang sebelum jam masuk ditolak.
  await page.getByLabel("Jam pulang", { exact: true }).fill(toHhmm(minutes - 30));
  await page.getByRole("button", { name: "Simpan jam absen harian" }).click();
  await expect(page.getByText("Jam absen harian disimpan.")).toHaveCount(0);
  const [saved] = await db<{ value: { endTime: string } }>("SELECT value FROM app_settings WHERE key = 'daily'");
  expect(saved.value.endTime).toBe(end);
});

test("H-02 wali kelas membuka absen harian dari berandanya", async ({ page }) => {
  await login(page, "guru2", undefined, "/guru");
  const section = page.getByTestId("daily-attendance");
  await expect(section).toContainText("Absen harian kelas wali");
  const card = section.locator("[data-slot=card]", { hasText: CLASS });
  await card.getByRole("button", { name: "Buka absen harian" }).click();
  await expect(page).toHaveURL(/\/guru\/sesi\/\d+$/);
  await expect(page.getByTestId("session-qr")).toBeVisible();
  await expect(page.getByTestId("roster-summary")).toContainText(`Belum absen: ${NIS.length}`);

  const session = await dailySession();
  expect(session).toBeTruthy();
  // Kembali ke beranda: kartu menandai sesi aktif dan menawarkan QR, bukan membuka lagi.
  await page.goto("/guru");
  await expect(card).toContainText("Sesi aktif");
  await expect(card.getByRole("link", { name: "Tampilkan QR dan daftar hadir" })).toBeVisible();
  await expect(card.getByRole("button", { name: /Buka absen harian/ })).toHaveCount(0);

  // Wali kelas lain (guru1) tidak melihat kelas ini.
  await page.context().clearCookies();
  await login(page, "guru1", undefined, "/guru");
  await expect(page.getByTestId("daily-attendance")).not.toContainText(CLASS);
});

test("H-03 siswa absen pagi (hadir dan terlambat) lalu absen pulang", async ({ browser }) => {
  const { id, qr_token: token } = await dailySession();

  const first = await student(browser, NIS[0]);
  await expect(first.getByTestId("daily-attendance")).toContainText("Wali kelas");
  await first.goto(absenUrl(id, token));
  await expect(status(first)).toContainText("Absen pagi berhasil");
  await expect(status(first)).not.toContainText("Terlambat");

  // Scan lagi sebelum absen pulang dibuka: ditolak dengan jamnya.
  await first.goto(absenUrl(id, token));
  await expect(status(first)).toContainText("Belum waktunya absen pulang");

  // Jam masuk dan sesi dibuka 10 menit lalu: lewat batas 5 menit, jadi terlambat. (Patokan terlambat adalah jam masuk
  // atau saat sesi dibuka, mana yang lebih akhir, sama seperti sesi pelajaran.)
  await shiftDailyHours(-10, 60);
  await db("UPDATE attendance_sessions SET opened_at = now() - interval '10 minutes' WHERE class_id = $1", [classId]);
  const second = await student(browser, NIS[1]);
  await second.goto(absenUrl(id, token));
  await expect(status(second)).toContainText("Absen pagi berhasil (Terlambat)");

  // Jam pulang 10 menit lagi: absen pulang (dibuka 15 menit sebelumnya) sudah bisa.
  await shiftDailyHours(-30, 10);
  await first.goto(absenUrl(id, token));
  await first.getByRole("button", { name: "Ya, absen pulang" }).click();
  await expect(status(first)).toContainText("Absen pulang berhasil");
  await first.goto("/siswa");
  await expect(first.getByTestId("daily-checkout")).toContainText(/pulang/i);
});

test("H-04 Admin TU melihat semua kelas dan membuka absen harian sebagai cadangan", async ({ page }) => {
  await loginAdmin(page);
  await page.getByRole("link", { name: "Absen Harian", exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/harian$/);
  await expect(page.getByTestId("daily-count")).toContainText("kelas sudah membuka absen harian hari ini");

  const opened = page.getByTestId("daily-row").filter({ hasText: CLASS });
  await expect(opened).toContainText("Wali kelas:");
  await expect(opened.getByRole("link", { name: "Lihat daftar hadir" })).toBeVisible();

  const backup = page.getByTestId("daily-row").filter({ hasText: BACKUP_CLASS });
  await backup.getByRole("button", { name: "Buka", exact: true }).click();
  await expect(page.getByText(`Buka absen harian ${BACKUP_CLASS} atas nama wali kelasnya?`)).toBeVisible();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(page).toHaveURL(/\/admin\/sesi\/\d+$/);
  await expect(page.getByTestId("session-qr")).toBeVisible();

  // Sesinya tetap milik wali kelas, jadi wali kelas bisa melanjutkannya.
  const [row] = await db<{ username: string }>(
    `SELECT u.username FROM attendance_sessions s JOIN teachers t ON t.id = s.teacher_id JOIN users u ON u.id = t.user_id
     WHERE s.class_id = $1 AND s.session_date = $2::date`,
    [backupClassId, today()],
  );
  expect(row.username).toBe("guru1");
});

test("H-05 rekap harian terpisah dari rekap per pelajaran", async ({ page }) => {
  // Hari sekolah sudah selesai: jam pulang 20 menit lalu dan waktu absen pulang sudah lewat.
  await shiftDailyHours(-90, -20);
  await db("UPDATE attendance_sessions SET expires_at = now() - interval '5 minutes' WHERE class_id = $1", [classId]);
  await loginAdmin(page);
  const period = `kelas=${encodeURIComponent(CLASS)}&dari=${today()}&sampai=${today()}`;
  await page.goto(`/admin/laporan?${period}`);
  await expect(page.getByTestId("report-meta")).toContainText("0 sesi");

  await page.getByRole("navigation", { name: "Jenis rekap" }).getByRole("link", { name: "Harian" }).click();
  await expect(page).toHaveURL(/jenis=harian/);
  await expect(page.getByTestId("report-meta")).toContainText("1 hari absen harian");
  await expect(page.getByRole("columnheader", { name: "Tidak absen pulang" })).toBeVisible();
  // Siswa 3 tidak absen pagi sama sekali: alpa harian.
  await expect(page.getByRole("row", { name: /Siswa Harian 3/ })).toContainText("0%");

  // Riwayat siswa: bagian absen harian tersendiri.
  await page.getByRole("link", { name: "Siswa Harian 2" }).click();
  const history = page.getByTestId("daily-history");
  await expect(history).toContainText("terlambat 1 kali");
  await expect(history).toContainText("Tidak absen pulang");
});

test("H-06 Guru BK melihat rekap harian di Rekap Kelas", async ({ page }) => {
  await login(page, "bk1", undefined, "/bk");
  await page.goto(`/bk/rekap?kelas=${encodeURIComponent(CLASS)}&dari=${today()}&sampai=${today()}`);
  await expect(page.getByTestId("report-meta")).toContainText("0 sesi");

  await page.getByRole("navigation", { name: "Jenis rekap" }).getByRole("link", { name: "Harian" }).click();
  await expect(page).toHaveURL(/jenis=harian/);
  await expect(page.getByTestId("report-meta")).toContainText("1 hari absen harian");
  await expect(page.getByRole("columnheader", { name: "Tidak absen pulang" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Siswa Harian 3/ })).toContainText("0%");

  // Ganti periode lewat form: tab Harian tetap terpilih.
  await page.getByRole("button", { name: "Tampilkan" }).click();
  await expect(page).toHaveURL(/jenis=harian/);
  await expect(page.getByTestId("report-meta")).toContainText("1 hari absen harian");
});
