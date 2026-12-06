// Perbaikan iterasi 2 dari hasil uji (docs/arsip/perbaikan-hasil-uji.md): PU-07 sampai PU-11,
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
import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import {
  clearClassData,
  db,
  ensureClass,
  ensureStudent,
  insertLeave,
  insertSchedule,
  insertSession,
  jakartaNow,
  login,
  loginAdmin,
  logout,
  setHomeroom,
  tooCloseToMidnight,
} from "./helpers";

test.describe.configure({ mode: "serial" });

const TODAY_CLASS = "XII ITERASI 2";
const TODAY_NIS = ["9960001", "9960002", "9960003", "9960004"];
const DAY_CLASS = "XII REKAP HARI";
const DAY_NIS = ["9961001", "9961002", "9961003"];
const OCTOBER = "dari=2026-10-01&sampai=2026-10-31";
/** Tanggal acuan skenario per hari: kelasnya ada di tahun ajaran yang memuat tanggal ini. */
const OCT_5 = "2026-10-05";

let todayClassId = 0;
let todaySessionId = 0;
let homeroomTeacherName = "";

const newToken = () => randomBytes(32).toString("base64url");

/** Kelas uji yang dikosongkan dari data tes sebelumnya; wali kelasnya guru1. */
async function resetClass(className: string, date?: string) {
  const classId = await ensureClass(className, { date });
  await clearClassData(classId);
  await setHomeroom(classId, "guru1");
  return classId;
}

async function addStudents(classId: number, nisList: string[], namePrefix: string) {
  const ids: number[] = [];
  for (const [i, nis] of nisList.entries()) ids.push(await ensureStudent(nis, `${namePrefix} ${i + 1}`, classId));
  return ids;
}

/** Jadwal guru2 sepanjang hari pada hari `day` (1 = Senin). */
const addSchedule = (classId: number, subject: string, day: number, date?: string) =>
  insertSchedule({ classId, subject, day, start: "00:01", end: "23:58", teacher: "guru2", date });

/** Isi sel angka satu baris rekap (tanpa NIS dan Nama). */
async function reportCells(page: Page, name: string) {
  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row).toBeVisible();
  return (await row.getByRole("cell").allTextContents()).slice(2);
}

test.describe("skenario hari ini", () => {
  test.skip(tooCloseToMidnight(), "Tes ini memakai tanggal hari ini; jalankan di luar 22:50-00:20 WIB.");

  test.beforeAll(async () => {
    const classId = await resetClass(TODAY_CLASS);
    todayClassId = classId;
    const ids = await addStudents(classId, TODAY_NIS, "Iterasi");
    const scheduleId = await addSchedule(classId, "Uji Iterasi 2", jakartaNow().weekday);
    homeroomTeacherName = (
      await db<{ name: string }>("SELECT t.name FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = 'guru1'")
    )[0].name;

    todaySessionId = await insertSession(scheduleId, {
      token: newToken(),
      openedAt: "now() - interval '15 minutes'",
      expiresAt: "now() - interval '1 minute'",
      status: "CLOSED",
    });
    await db(
      "INSERT INTO attendance (session_id, student_id, check_in_at, status) VALUES ($1, $2, now() - interval '14 minutes', 'HADIR')",
      [todaySessionId, ids[0]],
    );
    const today = jakartaNow().date;
    await insertLeave(ids[1], { type: "SAKIT", from: today, reason: "Demam tinggi sejak pagi", status: "APPROVED" });
    await insertLeave(ids[2], { type: "IZIN", from: today, reason: "Acara keluarga mendadak", status: "PENDING" });
  });

  // Jadwal guru2 sepanjang hari ini dihapus lagi setelah skenario selesai. Jika tertinggal, jadwal lain untuk guru2
  // di hari yang sama ditolak karena bentrok. Contohnya PU-13 (file 18), yang memakai hari Minggu: tes itu gagal
  // setiap kali seluruh tes dijalankan pada hari Minggu.
  test.afterAll(async () => {
    if (todayClassId) await clearClassData(todayClassId);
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
    const classId = await resetClass(DAY_CLASS, OCT_5);
    ids = await addStudents(classId, DAY_NIS, "Rekap");
    const monday = await addSchedule(classId, "Uji Rekap Hari", 1, OCT_5);
    await addSchedule(classId, "Uji Rekap Hari Rabu", 3, OCT_5);
    // Libur khusus kelas ini (I4-08: kelas terdampak disimpan di school_event_classes).
    const [event] = await db<{ id: number }>(
      "INSERT INTO school_events (name, type, date_from, date_to) VALUES ('Iterasi2 Libur Kelas', 'LIBUR', '2026-10-12', '2026-10-12') RETURNING id",
    );
    await db("INSERT INTO school_event_classes (event_id, class_id) VALUES ($1, $2)", [event.id, classId]);

    // Senin 5 Okt 08:00 WIB.
    const sessionId = await insertSession(monday, {
      token: newToken(),
      openedAt: "'2026-10-05 01:00:00'",
      expiresAt: "'2026-10-05 02:00:00'",
      status: "CLOSED",
    });
    await db(
      "INSERT INTO attendance (session_id, student_id, check_in_at, status) VALUES ($1, $2, '2026-10-05 01:02:00', 'HADIR')",
      [sessionId, ids[1]],
    );
    await insertLeave(ids[0], {
      type: "SAKIT",
      from: "2026-10-05",
      to: "2026-10-14",
      reason: "Dirawat di rumah sakit",
      status: "APPROVED",
    });
    await insertLeave(ids[1], {
      type: "IZIN",
      from: "2026-10-05",
      to: "2026-10-07",
      reason: "Mengantar orang tua berobat",
      status: "APPROVED",
    });
    await insertLeave(ids[2], { type: "IZIN", from: "2026-10-05", reason: "Belum diproses wali kelas", status: "PENDING" });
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
