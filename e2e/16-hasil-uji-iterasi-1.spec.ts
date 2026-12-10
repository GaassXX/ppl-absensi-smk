// Perbaikan iterasi 1 dari hasil uji (docs/arsip/perbaikan-hasil-uji.md): PU-01 sampai PU-05.
import { expect, test, type Browser } from "@playwright/test";
import { formatTime } from "../src/lib/time";
import {
  SCHOOL,
  absenUrl,
  db,
  ensureLiveSchedule,
  field,
  latestSessionToken,
  login,
  loginAdmin,
  logout,
  today,
  tooCloseToMidnight,
} from "./helpers";

const TZ = "Asia/Jakarta";
const LATE_AFTER_MINUTES = 5;

test.describe("PU-01 tombol setelah sesi berubah di tab lain", () => {
  test("Keluar di tab kedua setelah tab pertama logout berakhir di /login tanpa error", async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    const errors: string[] = [];
    b.on("pageerror", (e) => errors.push(e.message));

    await login(a, "guru1", undefined, "/guru");
    await b.goto("/guru");
    await logout(a);

    await b.getByRole("button", { name: "Keluar" }).click();
    await expect(b).toHaveURL("/login");
    await expect(b.getByRole("button", { name: "Masuk" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("tombol aksi guru setelah tab lain login sebagai siswa diarahkan ke /siswa tanpa error", async ({ context }) => {
    const teacher = await context.newPage();
    const other = await context.newPage();
    const errors: string[] = [];
    teacher.on("pageerror", (e) => errors.push(e.message));

    await login(teacher, "guru1", undefined, "/guru");
    await teacher.goto("/guru/dispensasi?kelas=XI%20RPL%201");
    await login(other, "2024001", undefined, "/siswa");

    await teacher.getByRole("button", { name: "Simpan dispensasi" }).click();
    await expect(teacher).toHaveURL("/siswa");
    expect(errors).toEqual([]);
  });
});

test.describe("PU-02 berganti akun di browser yang sama", () => {
  const accounts = [
    ["admin", "/admin"],
    ["guru1", "/guru"],
    ["2024001", "/siswa"],
    ["ortu1", "/orang-tua"],
    ["bk1", "/bk"],
  ] as const;

  test("lima akun berturut-turut lewat tombol Keluar", async ({ page }) => {
    for (const [username, home] of accounts) {
      await login(page, username, undefined, home);
      await expect(page.getByRole("button", { name: "Keluar" })).toBeVisible();
      await logout(page);
    }
  });

  test("lima akun berturut-turut dengan membuka /login saat masih login", async ({ page }) => {
    for (const [username, home] of accounts) {
      await login(page, username, undefined, home);
      await expect(page.getByRole("button", { name: "Keluar" })).toBeVisible();
    }
  });
});

test.describe("PU-03 ikon mata password", () => {
  test("di halaman login bisa dibuka-tutup dengan mouse dan keyboard", async ({ page }) => {
    await page.goto("/login");
    const input = page.getByLabel("Password", { exact: true });
    await input.fill("rahasia123");
    await expect(input).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Tampilkan password" }).click();
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveValue("rahasia123");

    const hide = page.getByRole("button", { name: "Sembunyikan password" });
    await hide.focus();
    await page.keyboard.press("Enter");
    await expect(input).toHaveAttribute("type", "password");
    await expect(page.getByRole("button", { name: "Tampilkan password" })).toBeFocused();
  });

  test("password yang sedang terlihat disembunyikan lagi saat form dikirim", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill("admin");
    const input = page.getByLabel("Password", { exact: true });
    await input.fill("salah");
    await page.getByRole("button", { name: "Tampilkan password" }).click();
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByText("Username atau password salah.")).toBeVisible();
    await expect(input).toHaveAttribute("type", "password");
  });

  test("ada juga di form password akun yang diisi Admin TU", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/siswa/baru");
    await expect(field(page, "Password awal (boleh kosong)")).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Tampilkan password" }).click();
    await expect(field(page, "Password awal (boleh kosong)")).toHaveAttribute("type", "text");
  });
});

test.describe("PU-04 jam batas tepat waktu", () => {
  test.skip(tooCloseToMidnight(), "Tes ini memakai jam pelajaran hari ini; jalankan di luar 22:50-00:20 WIB.");
  test.describe.configure({ mode: "serial" });

  const CLASS = "XII BATAS";
  const NIS = ["9950001", "9950002"];
  let scheduleId: number;

  async function studentPage(browser: Browser, nis: string) {
    const context = await browser.newContext({
      geolocation: { ...SCHOOL, accuracy: 10 },
      permissions: ["geolocation"],
      locale: "id-ID",
      timezoneId: TZ,
    });
    const page = await context.newPage();
    await login(page, nis, undefined, "/siswa");
    return page;
  }

  /** Jam batas tepat waktu sesi terbaru, dihitung dari opened_at di database. */
  async function expectedDeadline() {
    // Kolom timestamp tanpa zona waktu berisi UTC. Tanpa `AT TIME ZONE 'UTC'`, driver pg membacanya sebagai jam lokal mesin.
    const [row] = await db<{ opened_at: Date }>(
      "SELECT opened_at AT TIME ZONE 'UTC' AS opened_at FROM attendance_sessions WHERE schedule_id = $1 ORDER BY id DESC LIMIT 1",
      [scheduleId],
    );
    return formatTime(new Date(row.opened_at.getTime() + LATE_AFTER_MINUTES * 60_000), TZ, { seconds: true });
  }

  test.beforeAll(async () => {
    scheduleId = await ensureLiveSchedule(CLASS, "Uji Batas Waktu", NIS, "Batas");
    await db(
      "DELETE FROM attendance_events WHERE attendance_id IN (SELECT a.id FROM attendance a JOIN attendance_sessions s ON s.id = a.session_id WHERE s.schedule_id = $1)",
      [scheduleId],
    );
    await db("DELETE FROM attendance WHERE session_id IN (SELECT id FROM attendance_sessions WHERE schedule_id = $1)", [
      scheduleId,
    ]);
    await db("DELETE FROM attendance_sessions WHERE schedule_id = $1", [scheduleId]);
  });

  test("halaman sesi guru dan admin menampilkan jam batas, bukan hanya '5 menit'", async ({ page }) => {
    await login(page, "guru1", undefined, "/guru");
    await page
      .locator("[data-slot=card]", { hasText: "Uji Batas Waktu" })
      .getByRole("button", { name: "Buka sesi absensi" })
      .click();
    await expect(page).toHaveURL(/\/guru\/sesi\/\d+$/);
    const deadline = await expectedDeadline();
    await expect(page.getByTestId("on-time-until")).toContainText(`sampai ${deadline}`);
    await expect(page.getByText(`absen masuk setelah pukul ${deadline}`)).toBeVisible();
    await logout(page);

    const { id } = await latestSessionToken(scheduleId);
    await loginAdmin(page);
    await page.goto(`/admin/sesi/${id}`);
    await expect(page.getByText(`tepat waktu sampai ${deadline}`)).toBeVisible();
  });

  test("beranda siswa menampilkan jam batas saat belum absen", async ({ browser }) => {
    const page = await studentPage(browser, NIS[0]);
    const card = page.locator("[data-slot=card]", { hasText: "Uji Batas Waktu" });
    await expect(card.getByTestId("on-time-hint")).toContainText(
      `Absen paling lambat pukul ${await expectedDeadline()} agar tidak terlambat.`,
    );
  });

  test("siswa yang Terlambat melihat batas yang dilewatinya", async ({ browser }) => {
    const { id, qr_token } = await latestSessionToken(scheduleId);
    await db("UPDATE attendance_sessions SET opened_at = now() - interval '6 minutes' WHERE id = $1", [id]);
    const deadline = await expectedDeadline();

    const page = await studentPage(browser, NIS[1]);
    await page.goto(absenUrl(id, qr_token));
    const status = page.getByTestId("attendance-status");
    await expect(status).toContainText("Status: Terlambat");
    await expect(status).toContainText(`Batas tepat waktu sesi ini pukul ${deadline}.`);

    await page.goto("/siswa");
    const card = page.locator("[data-slot=card]", { hasText: "Uji Batas Waktu" });
    await expect(card.getByTestId("on-time-hint")).toContainText(`lewat dari batas tepat waktu ${deadline}`);
  });
});

test.describe("PU-05 ?kelas= bukan kelas wali", () => {
  test("guru diberi tahu dan tetap melihat kelas walinya sendiri", async ({ page }) => {
    // Kelas wali guru1 di tahun ajaran berjalan, urut tingkat lalu nama seperti di halaman Kelas Saya.
    const homerooms = await db<{ class_name: string }>(
      `SELECT c.name AS class_name FROM classes c
       JOIN academic_years y ON y.id = c.academic_year_id
       JOIN teachers t ON t.id = c.homeroom_teacher_id JOIN users u ON u.id = t.user_id
       WHERE u.username = 'guru1' AND y.start_date <= $1::date AND y.end_date >= $1::date
       ORDER BY c.grade, c.name`,
      [today()],
    );
    expect(homerooms.map((h) => h.class_name)).not.toContain("XI RPL 2");

    await login(page, "guru1", undefined, "/guru");
    await page.goto("/guru/kelas?kelas=XI%20RPL%202");
    await expect(page.getByTestId("not-homeroom")).toHaveText(
      `Anda bukan wali kelas XI RPL 2. Ditampilkan kelas wali Anda, ${homerooms[0].class_name}.`,
    );
    await expect(page.getByRole("heading", { name: `Kelas Saya · ${homerooms[0].class_name}` })).toBeVisible();

    // Tanpa ?kelas= atau dengan kelas walinya sendiri, pemberitahuan tidak muncul.
    await page.goto("/guru/kelas");
    await expect(page.getByTestId("not-homeroom")).toHaveCount(0);
  });
});
