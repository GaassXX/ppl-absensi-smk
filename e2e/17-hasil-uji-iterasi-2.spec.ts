// Perbaikan iterasi 2 dari hasil uji (docs/iterasi-perbaikan-hasil-uji.md): PU-07 sampai PU-11,
// angka izin sama di semua halaman (bagian 8 panduan uji).
//
// Skenario hari ini (kelas XII ITERASI 2, jadwal guru2, wali kelas guru1, satu sesi sudah ditutup):
//   Iterasi 1  hadir
//   Iterasi 2  sakit hari ini, disetujui
//   Iterasi 3  izin hari ini, masih menunggu
//   Iterasi 4  tidak absen tanpa keterangan
//
// Skenario per hari (kelas XII REKAP HARI, Oktober 2026, jadwal Senin dan Rabu, sesi hanya Senin 5 Okt,
// libur khusus kelas ini Senin 12 Okt):
//   Rekap 1  sakit 5-14 Okt disetujui              -> per sesi Sakit 1; per hari 5, 7, 14 = 3 hari sakit
//   Rekap 2  hadir 5 Okt, izin 5-7 Okt disetujui   -> per sesi Hadir 1; per hari hanya 7 Okt = 1 hari izin
//   Rekap 3  izin 5 Okt masih menunggu             -> per sesi Menunggu 1, Alpa 0
import { expect, test, type Page } from "@playwright/test";
import { db, jakartaNow, login, loginAdmin, logout, tooCloseToMidnight } from "./helpers";

test.describe.configure({ mode: "serial" });

const TODAY_CLASS = "XII ITERASI 2";
const TODAY_NIS = ["9960001", "9960002", "9960003", "9960004"];
const DAY_CLASS = "XII REKAP HARI";
const DAY_NIS = ["9961001", "9961002", "9961003"];
const OCTOBER = "dari=2026-10-01&sampai=2026-10-31";

let todaySessionId = 0;
let homeroomTeacherName = "";

async function resetClass(className: string) {
  await db("DELETE FROM attendance WHERE student_id IN (SELECT id FROM students WHERE class_name = $1)", [className]);
  await db("DELETE FROM leave_requests WHERE student_id IN (SELECT id FROM students WHERE class_name = $1)", [className]);
  await db("DELETE FROM attendance_sessions WHERE schedule_id IN (SELECT id FROM schedules WHERE class_name = $1)", [className]);
  await db("DELETE FROM schedules WHERE class_name = $1", [className]);
  await db("DELETE FROM homerooms WHERE class_name = $1", [className]);
  await db("DELETE FROM school_events WHERE $1 = ANY(class_names)", [className]);
}

async function addStudents(className: string, nisList: string[], namePrefix: string) {
  for (const [i, nis] of nisList.entries()) {
    await db(
      `INSERT INTO users (username, password_hash, role) SELECT $1::text, password_hash, 'STUDENT' FROM users WHERE username = 'admin'
       ON CONFLICT (username) DO NOTHING`,
      [nis],
    );
    await db(
      `INSERT INTO students (user_id, nis, name, class_name) SELECT id, $1::text, $2::text, $3::text FROM users WHERE username = $1::text
       ON CONFLICT (nis) DO NOTHING`,
      [nis, `${namePrefix} ${i + 1}`, className],
    );
  }
  return (await db<{ id: number }>("SELECT id FROM students WHERE nis = ANY($1::text[]) ORDER BY nis", [nisList])).map((r) => r.id);
}

async function addSchedule(className: string, subject: string, day: number) {
  const [row] = await db<{ id: number; teacher_id: number }>(
    `INSERT INTO schedules (teacher_id, class_name, subject, day, start_time, end_time)
     SELECT t.id, $1, $2, $3, '00:01', '23:58' FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = 'guru2'
     RETURNING id, teacher_id`,
    [className, subject, day],
  );
  return row;
}

const setHomeroom = (className: string) =>
  db("INSERT INTO homerooms (class_name, teacher_id) SELECT $1, t.id FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = 'guru1'", [
    className,
  ]);

/** Isi sel angka satu baris rekap (tanpa NIS dan Nama). */
async function reportCells(page: Page, name: string) {
  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row).toBeVisible();
  return (await row.getByRole("cell").allTextContents()).slice(2);
}

test.describe("skenario hari ini", () => {
  test.skip(tooCloseToMidnight(), "Tes ini memakai tanggal hari ini; jalankan di luar 22:50-00:20 WIB.");

  test.beforeAll(async () => {
    await resetClass(TODAY_CLASS);
    const ids = await addStudents(TODAY_CLASS, TODAY_NIS, "Iterasi");
    const schedule = await addSchedule(TODAY_CLASS, "Uji Iterasi 2", jakartaNow().weekday);
    await setHomeroom(TODAY_CLASS);
    homeroomTeacherName = (
      await db<{ name: string }>("SELECT t.name FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = 'guru1'")
    )[0].name;

    const [session] = await db<{ id: number }>(
      `INSERT INTO attendance_sessions (teacher_id, schedule_id, qr_token, opened_at, expires_at, status)
       VALUES ($1, $2, md5(random()::text) || md5(random()::text), now() - interval '15 minutes', now() - interval '1 minute', 'CLOSED')
       RETURNING id`,
      [schedule.teacher_id, schedule.id],
    );
    todaySessionId = session.id;
    await db("INSERT INTO attendance (session_id, student_id, check_in_at, status) VALUES ($1, $2, now() - interval '14 minutes', 'HADIR')", [
      session.id,
      ids[0],
    ]);
    const today = jakartaNow().date;
    await db(
      `INSERT INTO leave_requests (student_id, type, date_from, date_to, reason, status) VALUES
       ($1, 'SAKIT', $3::date, $3::date, 'Demam tinggi sejak pagi', 'APPROVED'),
       ($2, 'IZIN', $3::date, $3::date, 'Acara keluarga mendadak', 'PENDING')`,
      [ids[1], ids[2], today],
    );
  });

  test("PU-07 dashboard admin memisahkan izin dari tidak hadir", async ({ page }) => {
    await loginAdmin(page);
    await expect(page.getByTestId("today-stats")).toContainText("Izin/Sakit");
    const row = page.getByRole("row", { name: new RegExp(`Uji Iterasi 2 · ${TODAY_CLASS}`) });
    await expect(row).toContainText("1/4 hadir");
    await expect(row.getByTestId("leave-note")).toHaveText("1 izin/sakit · 1 izin menunggu");
  });

  test("PU-07 beranda guru mapel menampilkan izin dan wali kelas yang mengonfirmasi", async ({ page }) => {
    await login(page, "guru2", undefined, "/guru");
    const stats = page.locator("[data-slot=card]", { hasText: "Uji Iterasi 2" }).getByTestId("session-stats");
    await expect(stats).toContainText("1/4 hadir");
    await expect(stats.getByTestId("leave-note")).toHaveText("1 izin/sakit · 1 izin menunggu");
    await expect(stats.getByTestId("homeroom-note")).toContainText(`dikonfirmasi oleh wali kelas, ${homeroomTeacherName}`);
  });

  test("PU-10 daftar hadir menghitung izin menunggu terpisah dari tidak hadir", async ({ page }) => {
    await login(page, "guru2", undefined, "/guru");
    await page.goto(`/guru/sesi/${todaySessionId}`);
    const summary = page.getByTestId("roster-summary");
    await expect(summary).toContainText("Izin/Sakit: 1");
    await expect(summary).toContainText("Izin menunggu: 1");
    await expect(summary).toContainText("Tidak hadir: 1");
  });

  test("PU-08 beranda siswa menampilkan izin, bukan Tidak hadir", async ({ page }) => {
    const card = () => page.locator("[data-slot=card]", { hasText: "Uji Iterasi 2" });

    await login(page, TODAY_NIS[1], undefined, "/siswa");
    await expect(card()).toContainText("Sakit");
    await expect(card()).not.toContainText("Tidak hadir");
    await expect(page.getByTestId("today-leave")).toContainText("tercatat Sakit");
    await logout(page);

    await login(page, TODAY_NIS[2], undefined, "/siswa");
    await expect(card()).toContainText("Izin menunggu");
    await expect(page.getByTestId("today-leave")).toContainText("masih menunggu konfirmasi wali kelas");
    await logout(page);

    // Pembanding: tanpa izin tetap "Tidak hadir".
    await login(page, TODAY_NIS[3], undefined, "/siswa");
    await expect(card()).toContainText("Tidak hadir");
    await expect(page.getByTestId("today-leave")).toHaveCount(0);
  });

  test("PU-09 riwayat siswa memakai hitungan yang sama dengan laporan", async ({ page }) => {
    await login(page, TODAY_NIS[1], undefined, "/siswa");
    await page.goto("/siswa/riwayat");
    const summary = page.getByTestId("student-summary");
    await expect(summary).toContainText("Sakit1");
    await expect(summary).toContainText("Alpa0");
    const studentView = [await summary.textContent(), await page.getByTestId("leave-days").textContent()];
    expect(studentView[1]).toContain("sakit 1 hari");
    await logout(page);

    const today = jakartaNow().date;
    const [{ id }] = await db<{ id: number }>("SELECT id FROM students WHERE nis = $1", [TODAY_NIS[1]]);
    await loginAdmin(page);
    await page.goto(`/admin/laporan/siswa/${id}?dari=${today.slice(0, 7)}-01&sampai=${today}`);
    await expect(page.getByTestId("student-summary")).toHaveText(studentView[0]!);
    await expect(page.getByTestId("leave-days")).toHaveText(studentView[1]!);
  });

  test("PU-10 izin menunggu bukan Alpa; menjadi Alpa setelah ditolak", async ({ page }) => {
    const today = jakartaNow().date;
    const report = `/admin/laporan?kelas=${encodeURIComponent(TODAY_CLASS)}&dari=${today}&sampai=${today}`;
    await loginAdmin(page);
    await page.goto(report);
    // Hadir, Terlambat, Izin, Sakit, Dispensasi, Menunggu, Alpa, Tidak selesai, Manual, Kehadiran, Hari izin, Hari sakit
    expect(await reportCells(page, "Iterasi 2")).toEqual(["0", "0", "0", "1", "0", "0", "0", "0", "0", "0%", "0", "1"]);
    expect(await reportCells(page, "Iterasi 3")).toEqual(["0", "0", "0", "0", "0", "1", "0", "0", "0", "0%", "0", "0"]);
    expect(await reportCells(page, "Iterasi 4")).toEqual(["0", "0", "0", "0", "0", "0", "1", "0", "0", "0%", "0", "0"]);

    await page.goto("/admin/izin");
    const row = page.getByRole("row", { name: /Iterasi 3/ });
    await row.getByRole("button", { name: "Tolak" }).click();
    await row.getByRole("button", { name: "Ya, lanjutkan" }).click();
    await expect(page.getByRole("row", { name: /Iterasi 3/ })).toHaveCount(0);

    await page.goto(report);
    expect(await reportCells(page, "Iterasi 3")).toEqual(["0", "0", "0", "0", "0", "0", "1", "0", "0", "0%", "0", "0"]);
  });
});

test.describe("PU-11 hitungan per hari untuk rapor (D-04 pilihan c)", () => {
  let ids: number[] = [];

  test.beforeAll(async () => {
    await resetClass(DAY_CLASS);
    ids = await addStudents(DAY_CLASS, DAY_NIS, "Rekap");
    const monday = await addSchedule(DAY_CLASS, "Uji Rekap Hari", 1);
    await addSchedule(DAY_CLASS, "Uji Rekap Hari Rabu", 3);
    await setHomeroom(DAY_CLASS);
    await db(
      `INSERT INTO school_events (name, type, date_from, date_to, class_names) VALUES ('Iterasi2 Libur Kelas', 'LIBUR', '2026-10-12', '2026-10-12', $1)`,
      [[DAY_CLASS]],
    );

    // Senin 5 Okt 08:00 WIB.
    const [session] = await db<{ id: number }>(
      `INSERT INTO attendance_sessions (teacher_id, schedule_id, qr_token, opened_at, expires_at, status)
       VALUES ($1, $2, md5(random()::text) || md5(random()::text), '2026-10-05 01:00:00', '2026-10-05 02:00:00', 'CLOSED') RETURNING id`,
      [monday.teacher_id, monday.id],
    );
    await db("INSERT INTO attendance (session_id, student_id, check_in_at, status) VALUES ($1, $2, '2026-10-05 01:02:00', 'HADIR')", [
      session.id,
      ids[1],
    ]);
    await db(
      `INSERT INTO leave_requests (student_id, type, date_from, date_to, reason, status) VALUES
       ($1, 'SAKIT', '2026-10-05', '2026-10-14', 'Dirawat di rumah sakit', 'APPROVED'),
       ($2, 'IZIN', '2026-10-05', '2026-10-07', 'Mengantar orang tua berobat', 'APPROVED'),
       ($3, 'IZIN', '2026-10-05', '2026-10-05', 'Belum diproses wali kelas', 'PENDING')`,
      [ids[0], ids[1], ids[2]],
    );
  });

  // Hadir, Terlambat, Izin, Sakit, Dispensasi, Menunggu, Alpa, Tidak selesai, Manual, Kehadiran, Hari izin, Hari sakit
  const expected = {
    "Rekap 1": ["0", "0", "0", "1", "0", "0", "0", "0", "0", "0%", "0", "3"],
    "Rekap 2": ["1", "0", "0", "0", "0", "0", "0", "1", "0", "100%", "1", "0"],
    "Rekap 3": ["0", "0", "0", "0", "0", "1", "0", "0", "0", "0%", "0", "0"],
  };

  test("laporan admin, Kelas Saya, dan Rekap Kelas BK menampilkan angka yang sama", async ({ page }) => {
    const pages = [
      ["admin", "/admin", `/admin/laporan?kelas=${encodeURIComponent(DAY_CLASS)}&${OCTOBER}`],
      ["guru1", "/guru", `/guru/kelas?kelas=${encodeURIComponent(DAY_CLASS)}&${OCTOBER}`],
      ["bk1", "/bk", `/bk/rekap?kelas=${encodeURIComponent(DAY_CLASS)}&${OCTOBER}`],
    ] as const;
    for (const [username, home, url] of pages) {
      await login(page, username, undefined, home);
      await page.goto(url);
      for (const [name, cells] of Object.entries(expected)) {
        expect(await reportCells(page, name), `${username}: ${name}`).toEqual(cells);
      }
      await logout(page);
    }
  });

  test("detail siswa menampilkan hari sakit yang sama dengan rekap kelas", async ({ page }) => {
    await loginAdmin(page);
    await page.goto(`/admin/laporan/siswa/${ids[0]}?${OCTOBER}`);
    await expect(page.getByTestId("student-summary")).toContainText("Sakit1");
    await expect(page.getByTestId("leave-days")).toContainText("sakit 3 hari, izin 0 hari");
    await page.goto(`/admin/laporan/siswa/${ids[2]}?${OCTOBER}`);
    await expect(page.getByTestId("student-summary")).toContainText("Izin menunggu1");
    await expect(page.getByTestId("student-summary")).toContainText("Alpa0");
    await expect(page.getByTestId("pending-note")).toBeVisible();
  });
});
