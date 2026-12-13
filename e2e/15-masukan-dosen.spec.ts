// Masukan dosen setelah pengujian (docs/arsip/masukan-dosen.md): absen manual (MD-01), wali kelas
// (MD-03 s.d. MD-05), dispensasi (MD-06), kalender sekolah (MD-07), Guru BK (MD-08, MD-10),
// dan sesi kegiatan (MD-09). Nomor uji mengacu ke docs/arsip/uji-masukan-dosen.md.
import { randomBytes } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  SCHOOL,
  absenUrl,
  db,
  ensureClass,
  ensureLiveSchedule,
  ensureStudent,
  field,
  insertSchedule,
  insertSession,
  jakartaNow,
  login,
  loginAdmin,
  logout,
  setHomeroom,
  tooCloseToMidnight,
} from "./helpers";

test.skip(tooCloseToMidnight(), "Tes ini memakai jam pelajaran hari ini; jalankan di luar 22:50-00:20 WIB.");
test.describe.configure({ mode: "serial" });

const CLASS = "XII MASUKAN";
const NIS = ["9940001", "9940002", "9940003", "9940004"];
const HOLIDAY_CLASS = "XII LIBUR";
const BK_CLASS = "XII BK";
const BK_NIS = "9940021";
let scheduleId: number;
let sessionId: number;
let studentIds: number[] = [];

const newToken = () => randomBytes(32).toString("base64url");
const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

function shiftDate(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function cleanEvents() {
  const events = "SELECT id FROM school_events WHERE name LIKE 'E2E %'";
  await db(
    `DELETE FROM attendance_events WHERE attendance_id IN (SELECT a.id FROM attendance a JOIN attendance_sessions s ON s.id = a.session_id WHERE s.event_id IN (${events}))`,
  );
  await db(`DELETE FROM attendance WHERE session_id IN (SELECT id FROM attendance_sessions WHERE event_id IN (${events}))`);
  await db(`DELETE FROM attendance_sessions WHERE event_id IN (${events})`);
  await db("DELETE FROM school_events WHERE name LIKE 'E2E %'");
}

async function studentPage(browser: Browser, nis: string) {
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

async function recordManual(page: Page, name: string, reason: string, status = "HADIR") {
  const row = page.getByRole("row", { name: new RegExp(name) });
  await row.getByRole("button", { name: `Absen manual ${name}` }).click();
  await row.getByLabel(`Status ${name}`).selectOption(status);
  await row.getByLabel(`Alasan absen manual ${name}`).fill(reason);
  await row.getByRole("button", { name: "Simpan" }).click();
  return row;
}

test.beforeAll(async () => {
  await cleanEvents();
  scheduleId = await ensureLiveSchedule(CLASS, "Uji Masukan", NIS, "Masukan");
  await ensureLiveSchedule(HOLIDAY_CLASS, "Uji Libur", ["9940011"], "Libur");
  studentIds = (await db<{ id: number }>("SELECT id FROM students WHERE nis = ANY($1::text[]) ORDER BY nis", [NIS])).map(
    (r) => r.id,
  );

  await db(
    "DELETE FROM attendance_events WHERE attendance_id IN (SELECT a.id FROM attendance a JOIN attendance_sessions s ON s.id = a.session_id WHERE s.schedule_id = $1)",
    [scheduleId],
  );
  await db("DELETE FROM attendance WHERE session_id IN (SELECT id FROM attendance_sessions WHERE schedule_id = $1)", [
    scheduleId,
  ]);
  await db("DELETE FROM attendance_sessions WHERE schedule_id = $1", [scheduleId]);
  await db("DELETE FROM leave_requests WHERE student_id = ANY($1::int[])", [studentIds]);
  // W-01 menetapkan wali kelas lewat halaman Kelas, jadi mulai tanpa wali kelas.
  await setHomeroom(await ensureClass(CLASS), null);

  sessionId = await insertSession(scheduleId, { token: newToken(), expiresAt: "now() + interval '1 hour'" });
});

test.afterAll(async () => {
  await cleanEvents();
});

// ---------- MD-01: absen manual ----------

test("M-01 guru menandai absen manual dengan alasan dan tercatat di audit log", async ({ page }) => {
  await login(page, "guru1", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);

  const row = page.getByRole("row", { name: /Masukan 1/ });
  await row.getByRole("button", { name: "Absen manual Masukan 1" }).click();
  await row.getByRole("button", { name: "Simpan" }).click();
  await expect(row).toContainText("Tuliskan alasan minimal 5 karakter");

  await row.getByLabel("Status Masukan 1").selectOption("TERLAMBAT");
  await row.getByLabel("Alasan absen manual Masukan 1").fill("HP siswa mati");
  await row.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByRole("row", { name: /Masukan 1/ })).toContainText("Terlambat");
  await expect(page.getByRole("row", { name: /Masukan 1/ })).toContainText("Manual");
  await expect(page.getByRole("row", { name: /Masukan 1/ })).toContainText("Alasan: HP siswa mati");
  await expect(page.getByTestId("roster-summary")).toContainText("Manual: 1");

  const [attendance] = await db<{ method: string; manual_reason: string; status: string }>(
    "SELECT a.method, a.manual_reason, a.status FROM attendance a JOIN students s ON s.id = a.student_id WHERE a.session_id = $1 AND s.nis = $2",
    [sessionId, NIS[0]],
  );
  expect(attendance).toEqual({ method: "MANUAL", manual_reason: "HP siswa mati", status: "TERLAMBAT" });
  const audit = await db(
    "SELECT 1 FROM audit_logs WHERE action = 'ATTENDANCE_MANUAL' AND detail->>'nis' = $1 AND detail->>'reason' = 'HP siswa mati'",
    [NIS[0]],
  );
  expect(audit).toHaveLength(1);
  // Absen manual tidak menyimpan koordinat.
  const events = await db(
    "SELECT 1 FROM attendance_events e JOIN attendance a ON a.id = e.attendance_id WHERE a.session_id = $1",
    [sessionId],
  );
  expect(events).toHaveLength(0);
});

test("M-02 absen manual yang salah bisa dibatalkan", async ({ page }) => {
  await login(page, "guru1", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);
  await recordManual(page, "Masukan 2", "Kamera HP rusak");
  const row = page.getByRole("row", { name: /Masukan 2/ });
  await expect(row).toContainText("Manual");

  await row.getByRole("button", { name: "Batalkan manual" }).click();
  await row.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(page.getByRole("row", { name: /Masukan 2/ })).toContainText("Belum absen");
  const rows = await db("SELECT 1 FROM attendance WHERE session_id = $1 AND student_id = $2", [sessionId, studentIds[1]]);
  expect(rows).toHaveLength(0);
  const audit = await db("SELECT 1 FROM audit_logs WHERE action = 'ATTENDANCE_MANUAL_CANCEL' AND detail->>'nis' = $1", [NIS[1]]);
  expect(audit.length).toBeGreaterThan(0);
});

test("M-03 sesi hari sebelumnya tidak bisa diisi absen manual", async ({ page }) => {
  const oldId = await insertSession(scheduleId, {
    token: newToken(),
    openedAt: "now() - interval '1 day'",
    expiresAt: "now() - interval '23 hours'",
    status: "CLOSED",
  });
  try {
    await login(page, "guru1", undefined, "/guru");
    await page.goto(`/guru/sesi/${oldId}`);
    await expect(page.getByTestId("roster-summary")).toBeVisible();
    await expect(page.getByRole("button", { name: /Absen manual/ })).toHaveCount(0);
  } finally {
    await db("DELETE FROM attendance_sessions WHERE id = $1", [oldId]);
  }
});

test("M-04 guru lain tidak bisa membuka sesi tersebut", async ({ page }) => {
  await login(page, "guru2", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("M-05 laporan dan detail siswa menandai absen manual", async ({ page }) => {
  const today = jakartaNow().date;
  await loginAdmin(page);
  await page.goto(`/admin/laporan?kelas=${encodeURIComponent(CLASS)}&dari=${today}&sampai=${today}`);
  const row = page.getByRole("row", { name: /Masukan 1/ });
  await expect(row).toBeVisible();
  // Hadir, Terlambat, Izin, Sakit, Dispensasi, Menunggu, Alpa, Tidak selesai, Manual, Kehadiran, Hari izin, Hari sakit
  expect((await row.getByRole("cell").allTextContents()).slice(2)).toEqual([
    "0",
    "1",
    "0",
    "0",
    "0",
    "0",
    "0",
    "0",
    "1",
    "100%",
    "0",
    "0",
  ]);

  await row.getByRole("link", { name: "Masukan 1" }).click();
  await expect(page.getByTestId("manual-note")).toContainText("1 kehadiran dicatat manual");
  await expect(page.getByText("Absen manual: HP siswa mati")).toBeVisible();
});

// ---------- MD-03 s.d. MD-05: wali kelas ----------

test("W-01 admin menetapkan wali kelas dari daftar kelas", async ({ page }) => {
  // I4-03: wali kelas diatur langsung di daftar kelas tahun ajaran berjalan.
  await loginAdmin(page);
  await page.goto("/admin/kelas");
  const row = page.getByRole("row", { name: new RegExp(CLASS) });
  await row.getByLabel(`Wali kelas ${CLASS}`).selectOption({ label: "Siti Rahmawati (199002022015022002)" });
  await row.getByRole("button", { name: "Simpan" }).click();
  await expect(row).toContainText(`Wali kelas ${CLASS} disimpan: Siti Rahmawati.`);
  // guru2 juga wali kelas XI RPL 2 (seed); boleh, tetapi diberi tahu agar tidak terjadi tanpa sengaja.
  await expect(row).toContainText(/Siti Rahmawati juga wali kelas .*XI RPL 2/);

  const [homeroom] = await db<{ username: string }>(
    "SELECT u.username FROM classes c JOIN teachers t ON t.id = c.homeroom_teacher_id JOIN users u ON u.id = t.user_id WHERE c.id = $1",
    [await ensureClass(CLASS)],
  );
  expect(homeroom.username).toBe("guru2");
});

test("W-02 izin siswa dikonfirmasi wali kelasnya, bukan guru lain", async ({ page }) => {
  const today = jakartaNow().date;
  await login(page, NIS[2], undefined, "/siswa");
  await page.goto("/siswa/izin");
  await expect(page.getByText("Pengajuan dikonfirmasi oleh wali kelas Anda, Siti Rahmawati.")).toBeVisible();
  await field(page, "Jenis").selectOption({ label: "Izin" });
  await field(page, "Dari tanggal").fill(today);
  await field(page, "Sampai tanggal").fill(today);
  await field(page, "Alasan").fill("Mengantar orang tua berobat ke rumah sakit.");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Pengajuan terkirim dan menunggu konfirmasi wali kelas (Siti Rahmawati).")).toBeVisible();
  await logout(page);

  // guru1 juga wali kelas (XI RPL 1), tetapi bukan untuk kelas ini.
  await login(page, "guru1", undefined, "/guru");
  await page.goto("/guru/izin");
  await expect(page.getByRole("row", { name: /Masukan 3/ })).toHaveCount(0);
  await logout(page);

  await login(page, "guru2", undefined, "/guru");
  const nav = page.getByRole("navigation", { name: "Navigasi utama" }).filter({ visible: true });
  await expect(nav.getByRole("link", { name: "Kelas Saya" })).toBeVisible();
  await nav.getByRole("link", { name: "Izin" }).click();
  const row = page.getByRole("row", { name: /Masukan 3/ });
  await expect(row).toContainText("Mengantar orang tua");
  await row.getByRole("button", { name: "Setujui" }).click();
  await expect(page.getByRole("row", { name: /Masukan 3/ })).toHaveCount(0);
  await expect(page.getByTestId("flash-message")).toContainText(/Masukan 3 \(.+\) disetujui\./);

  const [leave] = await db<{ status: string; reviewer: string }>(
    "SELECT l.status, u.username AS reviewer FROM leave_requests l JOIN users u ON u.id = l.reviewed_by WHERE l.student_id = $1",
    [studentIds[2]],
  );
  expect(leave).toEqual({ status: "APPROVED", reviewer: "guru2" });
  const audit = await db(
    "SELECT 1 FROM audit_logs WHERE action = 'LEAVE_APPROVE' AND detail->>'reviewerRole' = 'WALI_KELAS' AND detail->>'className' = $1",
    [CLASS],
  );
  expect(audit.length).toBeGreaterThan(0);
});

test("W-03 wali kelas melihat rekap kelasnya dan tidak bisa membuka siswa kelas lain", async ({ page }) => {
  await login(page, "guru2", undefined, "/guru");
  await page.goto(`/guru/kelas?kelas=${encodeURIComponent(CLASS)}`);
  await expect(page.getByRole("heading", { name: `Kelas Saya · ${CLASS}` })).toBeVisible();
  await page.getByRole("link", { name: "Masukan 1" }).click();
  await expect(page.getByRole("heading", { name: "Masukan 1" })).toBeVisible();
  await expect(page.getByTestId("student-summary")).toBeVisible();

  const [other] = await db<{ id: number }>("SELECT id FROM students WHERE nis = '2024001'"); // XI RPL 1, wali kelas guru1
  await page.goto(`/guru/kelas/siswa/${other.id}`);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("W-04 guru yang bukan wali kelas tidak melihat menu wali kelas", async ({ page }) => {
  const teacherUser = "guru_e2e_biasa";
  await db(
    `INSERT INTO users (username, password_hash, role) SELECT $1::text, password_hash, 'TEACHER' FROM users WHERE username = 'admin' ON CONFLICT (username) DO NOTHING`,
    [teacherUser],
  );
  await db(
    `INSERT INTO teachers (user_id, nip, name) SELECT id, '19990101000000001', 'Guru Biasa' FROM users WHERE username = $1 ON CONFLICT (nip) DO NOTHING`,
    [teacherUser],
  );
  await login(page, teacherUser, undefined, "/guru");
  const nav = page.getByRole("navigation", { name: "Navigasi utama" }).filter({ visible: true });
  await expect(nav.getByRole("link", { name: "Kelas Saya" })).toHaveCount(0);
  // D-01 revisi: dispensasi hanya dibuat wali kelas atau Admin TU.
  await expect(nav.getByRole("link", { name: "Dispensasi" })).toHaveCount(0);
  await page.goto("/guru/kelas");
  await expect(page.getByText("Anda belum ditetapkan sebagai wali kelas.")).toBeVisible();
  await page.goto(`/guru/dispensasi?kelas=${encodeURIComponent(CLASS)}`);
  await expect(page.getByTestId("not-homeroom")).toContainText("Dispensasi dibuat oleh wali kelas siswa atau Admin TU.");
  await expect(page.getByRole("button", { name: "Simpan dispensasi" })).toHaveCount(0);
});

// ---------- MD-06: dispensasi ----------

test("D-01 wali kelas membuat dispensasi untuk beberapa siswa sekaligus", async ({ browser, page }) => {
  // guru2 menjadi wali kelas ini di W-01. Satu-satunya kelas wali lainnya XI RPL 2, jadi kelas dipilih lewat alamat.
  await login(page, "guru2", undefined, "/guru");
  await page.goto(`/guru/dispensasi?kelas=${encodeURIComponent(CLASS)}`);
  await page.getByLabel(/Masukan 3/).check(); // sudah izin disetujui hari ini, harus dilewati
  await page.getByLabel(/Masukan 4/).check();
  await field(page, "Kegiatan").fill("Lomba LKS tingkat kota");
  await page.getByRole("button", { name: "Simpan dispensasi" }).click();
  await expect(page.getByText("Dispensasi dibuat untuk 1 siswa.")).toBeVisible();
  await expect(page.getByText(/1 siswa dilewati .*Masukan 3/)).toBeVisible();
  await expect(page.getByRole("row", { name: /Masukan 4/ })).toContainText("Lomba LKS tingkat kota");

  const [leave] = await db<{ status: string; type: string }>("SELECT status, type FROM leave_requests WHERE student_id = $1", [
    studentIds[3],
  ]);
  expect(leave).toEqual({ status: "APPROVED", type: "DISPENSASI" });

  // Sesinya milik guru1 (guru mapel).
  await logout(page);
  await login(page, "guru1", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);
  await expect(page.getByRole("row", { name: /Masukan 4/ })).toContainText("Dispensasi");
  await expect(page.getByTestId("roster-summary")).toContainText("Dispensasi: 1");

  const student = await studentPage(browser, NIS[3]);
  await student.goto("/siswa/izin");
  const item = student.getByTestId("leave-item").first();
  await expect(item).toContainText("Dispensasi");
  await expect(item).toContainText("Disetujui");
  await expect(student.getByRole("button", { name: "Batalkan" })).toHaveCount(0);
});

test("D-02 dispensasi tidak muncul di antrean konfirmasi izin Admin TU", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/izin?status=APPROVED");
  await expect(page.getByRole("row", { name: /Masukan 4/ })).toHaveCount(0);
  await page.goto("/admin/dispensasi");
  // Nama pembuat, bukan username (PU-15).
  await expect(page.getByRole("row", { name: /Masukan 4/ })).toContainText("Siti Rahmawati");
});

test("D-03 wali kelas tidak bisa membuat dispensasi untuk siswa kelas lain, Admin TU bisa", async ({ page }) => {
  const reason = "E2E Lomba kelas lain";
  // 2024001 ada di XI RPL 1 (wali kelas guru1), bukan kelas wali guru2.
  const [other] = await db<{ id: number }>("SELECT id FROM students WHERE nis = '2024001'");
  try {
    await login(page, "guru2", undefined, "/guru");
    await page.goto(`/guru/dispensasi?kelas=${encodeURIComponent("XI RPL 1")}`);
    // Kelas yang bukan kelas wali tidak bisa dipilih, jadi form tidak muncul.
    await expect(page.getByRole("button", { name: "Simpan dispensasi" })).toHaveCount(0);
    await expect(page.getByRole("option", { name: "XI RPL 1" })).toHaveCount(0);

    // Kiriman yang diubah di browser tetap ditolak server.
    await page.goto(`/guru/dispensasi?kelas=${encodeURIComponent(CLASS)}`);
    const box = page.getByLabel(/Masukan 1/);
    await box.evaluate((el, id) => el.setAttribute("value", String(id)), other.id);
    await box.check();
    await field(page, "Kegiatan").fill(reason);
    await page.getByRole("button", { name: "Simpan dispensasi" }).click();
    await expect(page.getByText(/Anda hanya bisa membuat dispensasi untuk siswa kelas wali Anda/)).toBeVisible();
    expect(await db("SELECT 1 FROM leave_requests WHERE reason = $1", [reason])).toHaveLength(0);
    expect(
      await db("SELECT 1 FROM audit_logs WHERE action = 'DISPENSATION_REJECTED' AND detail->'studentIds' @> $1::jsonb", [
        JSON.stringify([other.id]),
      ]),
    ).not.toHaveLength(0);
    await logout(page);

    await loginAdmin(page);
    await page.goto(`/admin/dispensasi?kelas=${encodeURIComponent("XI RPL 1")}`);
    await page.getByLabel(/Rizky Wijaya/).check();
    await field(page, "Kegiatan").fill(reason);
    await page.getByRole("button", { name: "Simpan dispensasi" }).click();
    await expect(page.getByText("Dispensasi dibuat untuk 1 siswa.")).toBeVisible();
  } finally {
    await db("DELETE FROM leave_requests WHERE reason = $1", [reason]);
  }
});

test("D-04 wali kelas dengan satu kelas langsung melihat siswa kelasnya", async ({ page }) => {
  // Guru uji dari W-04, sementara dijadikan wali satu kelas.
  const id = await ensureClass("XII DISPENSASI", { homeroom: "guru_e2e_biasa" });
  await ensureStudent("9940031", "Dispensasi Satu", id);
  try {
    await login(page, "guru_e2e_biasa", undefined, "/guru");
    const nav = page.getByRole("navigation", { name: "Navigasi utama" }).filter({ visible: true });
    await nav.getByRole("link", { name: "Dispensasi" }).click();
    await expect(page.getByText("Siswa kelas XII DISPENSASI", { exact: true })).toBeVisible();
    await expect(page.getByLabel(/Dispensasi Satu/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Tampilkan siswa" })).toHaveCount(0);
    await expect(page.getByText("Ada siswa dari kelas lain?")).toHaveCount(0);
  } finally {
    await setHomeroom(id, null);
  }
});

// ---------- MD-07 dan MD-09: kalender dan sesi kegiatan ----------

test("K-01 hari libur untuk satu kelas: sesi pelajaran kelas itu tidak bisa dibuka", async ({ browser, page }) => {
  const today = jakartaNow().date;
  await loginAdmin(page);
  await page.goto("/admin/kalender/baru");
  await field(page, "Nama").fill("E2E Libur Kelas");
  await field(page, "Dari tanggal").fill(today);
  await field(page, "Sampai tanggal").fill(today);
  await page.getByRole("checkbox", { name: HOLIDAY_CLASS, exact: true }).check();
  await page.getByRole("button", { name: "Tambah ke kalender" }).click();
  await expect(page).toHaveURL("/admin/kalender");
  await expect(page.getByRole("row", { name: /E2E Libur Kelas/ })).toContainText(HOLIDAY_CLASS);
  await logout(page);

  await login(page, "guru1", undefined, "/guru");
  await expect(page.getByTestId("today-events")).toContainText("Libur: E2E Libur Kelas");
  const holidayCard = page.locator("[data-slot=card]", { hasText: "Uji Libur" });
  await expect(holidayCard).toContainText("Libur: E2E Libur Kelas");
  await expect(holidayCard.getByRole("button", { name: /Buka sesi/ })).toHaveCount(0);
  // Kelas lain di hari yang sama tetap bisa dibuka.
  await expect(
    page.locator("[data-slot=card]", { hasText: "Uji Masukan" }).getByRole("link", { name: /Tampilkan QR/ }),
  ).toBeVisible();

  const student = await studentPage(browser, "9940011");
  await expect(student.getByTestId("today-events")).toContainText("Libur: E2E Libur Kelas");
});

test("K-02 sesi kegiatan dibuka penanggung jawab dan dicatat terpisah dari rekap pelajaran", async ({ browser, page }) => {
  const { date: today, minutes } = jakartaNow();
  await loginAdmin(page);
  await page.goto("/admin/kalender/baru");
  await field(page, "Nama").fill("E2E Class Meeting");
  await field(page, "Jenis").selectOption("KEGIATAN");
  await field(page, "Dari tanggal").fill(today);
  await field(page, "Sampai tanggal").fill(today);
  await page.getByRole("checkbox", { name: CLASS, exact: true }).check();
  await field(page, "Guru penanggung jawab").selectOption({ label: "Budi Santoso (198501012010011001)" });
  await field(page, "Jam mulai").fill(hhmm(minutes - 10));
  await field(page, "Jam selesai").fill(hhmm(Math.min(minutes + 60, 23 * 60 + 59)));
  await page.getByRole("button", { name: "Tambah ke kalender" }).click();
  await expect(page).toHaveURL("/admin/kalender");
  await logout(page);

  await login(page, "guru1", undefined, "/guru");
  const card = page.locator("[data-slot=card]", { hasText: "E2E Class Meeting" });
  await card.getByRole("button", { name: "Buka sesi kegiatan" }).click();
  await expect(page).toHaveURL(/\/guru\/sesi\/\d+$/);
  await expect(page.getByRole("heading", { name: /Kegiatan: E2E Class Meeting/ })).toBeVisible();
  await expect(page.getByTestId("session-qr")).toBeVisible();

  const [session] = await db<{ id: number; qr_token: string }>(
    "SELECT s.id, s.qr_token FROM attendance_sessions s JOIN school_events e ON e.id = s.event_id WHERE e.name = 'E2E Class Meeting'",
  );
  const student = await studentPage(browser, NIS[1]);
  await student.goto(absenUrl(session.id, session.qr_token));
  await expect(student.getByTestId("attendance-status")).toContainText("Absen masuk berhasil");

  await page.reload();
  await expect(page.getByRole("row", { name: /Masukan 2/ })).toContainText("Hadir");

  // Rekap pelajaran hanya menghitung sesi KBM (satu sesi hari ini), bukan sesi kegiatan.
  await logout(page);
  await loginAdmin(page);
  await page.goto(`/admin/laporan?kelas=${encodeURIComponent(CLASS)}&dari=${today}&sampai=${today}`);
  await expect(page.getByTestId("report-meta")).toContainText("1 sesi");
  await page.getByRole("link", { name: "Masukan 2" }).click();
  await expect(page.getByTestId("event-history")).toContainText("E2E Class Meeting");

  // D-20: dashboard juga hanya menjumlahkan sesi pelajaran. Sesi kegiatan tetap tampil di tabel, bertanda Kegiatan.
  const [expected] = await db<{ hadir: number; lessons: number; events: number }>(
    `SELECT (SELECT count(*)::int FROM attendance a JOIN attendance_sessions s ON s.id = a.session_id
              WHERE s.session_date = $1 AND s.event_id IS NULL AND a.status = 'HADIR') AS hadir,
            (SELECT count(*)::int FROM attendance_sessions WHERE session_date = $1 AND event_id IS NULL) AS lessons,
            (SELECT count(*)::int FROM attendance_sessions WHERE session_date = $1 AND event_id IS NOT NULL) AS events`,
    [today],
  );
  await page.goto("/admin");
  const stats = page.getByTestId("today-stats");
  await expect(stats.getByText("Hadir", { exact: true }).locator("..")).toContainText(String(expected.hadir));
  const stat = (label: string) => stats.locator("div", { has: page.getByText(label, { exact: true }) }).locator("dd");
  await expect(stat("Sesi pelajaran hari ini")).toHaveText(String(expected.lessons));
  await expect(stat("Sesi kegiatan hari ini")).toHaveText(String(expected.events));
  await expect(page.getByRole("row", { name: /Kegiatan: E2E Class Meeting/ })).toContainText("Kegiatan");

  await page.goto("/admin/kalender");
  await page.getByRole("link", { name: "E2E Class Meeting" }).click();
  await expect(page.getByRole("heading", { name: "Kehadiran kegiatan" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hapus dari kalender" })).toHaveCount(0);
});

// ---------- MD-08 dan MD-10: Guru BK ----------

test.describe("Guru BK", () => {
  let bkStudentId: number;

  test.beforeAll(async () => {
    const bkClass = await ensureClass(BK_CLASS, { homeroom: "guru2" });
    bkStudentId = await ensureStudent(BK_NIS, "Siswa BK", bkClass);
    await db("DELETE FROM counseling_notes WHERE student_id = $1", [bkStudentId]);
    await db("DELETE FROM attendance_sessions WHERE schedule_id IN (SELECT id FROM schedules WHERE class_id = $1)", [bkClass]);
    await db("DELETE FROM schedules WHERE class_id = $1", [bkClass]);
    const scheduleId = await insertSchedule({
      classId: bkClass,
      subject: "Uji BK",
      day: 1,
      start: "07:00",
      end: "08:00",
      teacher: "guru2",
    });
    // Tiga sesi yang sudah ditutup dalam 30 hari terakhir tanpa kehadiran: alpa 3 kali.
    for (const days of [2, 3, 4]) {
      await insertSession(scheduleId, {
        token: newToken(),
        openedAt: `now() - interval '${days} days'`,
        expiresAt: `now() - interval '${days} days' + interval '1 hour'`,
        status: "CLOSED",
      });
    }
    await db("DELETE FROM app_settings WHERE key = 'attention'");
  });

  test("B-01 Guru BK melihat siswa yang sering alpa dan menulis catatan tindak lanjut", async ({ page }) => {
    await login(page, "bk1", undefined, "/bk");
    await expect(page.getByRole("heading", { name: "Halo, Rina Marlina" })).toBeVisible();
    const row = page.getByRole("row", { name: /Siswa BK/ });
    await expect(row).toContainText(BK_CLASS);
    expect((await row.getByRole("cell").allTextContents())[2]).toBe("3");

    await row.getByRole("link", { name: "Siswa BK" }).click();
    await expect(page.getByRole("heading", { name: "Siswa BK" })).toBeVisible();
    await field(page, "Catatan").fill("Pemanggilan siswa dan orang tua, alasan alpa sedang ditelusuri.");
    await page.getByRole("button", { name: "Simpan catatan" }).click();
    await expect(page.getByText("Catatan disimpan.")).toBeVisible();
    const notes = page.getByTestId("counseling-notes");
    await expect(notes).toContainText("Pemanggilan siswa dan orang tua");
    await expect(notes).toContainText("Dalam proses");
    await notes.getByRole("button", { name: "Tandai selesai" }).click();
    await expect(notes).toContainText("Selesai");
  });

  test("B-02 catatan BK terlihat oleh wali kelas siswa, tidak oleh guru lain", async ({ page }) => {
    const today = jakartaNow().date;
    await login(page, "guru2", undefined, "/guru");
    await page.goto(`/guru/kelas?kelas=${encodeURIComponent(BK_CLASS)}&dari=${shiftDate(today, -10)}&sampai=${today}`);
    await expect(page.getByRole("row", { name: /Siswa BK/ })).toContainText("Perlu perhatian");
    // Tanda "Perlu perhatian" ada di bawah nama, jadi di layar laptop tabel tidak perlu digeser untuk melihat Kehadiran.
    const scroller = page.getByRole("table").locator("..");
    expect(await scroller.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.goto(`/guru/kelas/siswa/${bkStudentId}`);
    await expect(page.getByTestId("counseling-notes")).toContainText("Pemanggilan siswa dan orang tua");
    await logout(page);

    await login(page, "guru1", undefined, "/guru");
    await page.goto(`/guru/kelas/siswa/${bkStudentId}`);
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  });

  test("B-03 Admin TU mengubah batas perhatian", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/pengaturan");
    await field(page, "Batas alpa").fill("4");
    await page.getByRole("button", { name: "Simpan pengaturan" }).click();
    await expect(page.getByText("Pengaturan disimpan.")).toBeVisible();
    await logout(page);

    try {
      await login(page, "bk1", undefined, "/bk");
      await expect(page.getByTestId("attention-meta")).toBeVisible();
      await expect(page.getByRole("row", { name: /Siswa BK/ })).toHaveCount(0);
    } finally {
      await db("DELETE FROM app_settings WHERE key = 'attention'");
    }
  });

  test("B-04 Guru BK hanya bisa membuka halamannya sendiri", async ({ page }) => {
    await login(page, "bk1", undefined, "/bk");
    for (const path of ["/admin", "/guru", "/siswa", "/orang-tua"]) {
      await page.goto(path);
      await expect(page, `membuka ${path}`).toHaveURL("/bk");
    }
    await logout(page);
    await login(page, "guru1", undefined, "/guru");
    await page.goto("/bk");
    await expect(page).toHaveURL("/guru");
  });

  test("B-05 Admin TU menambah akun Guru BK", async ({ page }) => {
    const suffix = String(Date.now()).slice(-6);
    await loginAdmin(page);
    await page.goto("/admin/bk/baru");
    await field(page, "NIP").fill(`1990${suffix}0001`);
    await field(page, "Nama lengkap").fill("Guru BK Uji");
    await field(page, "Username").fill(`bk.uji${suffix}`);
    await field(page, "Password awal").fill("password123");
    await page.getByRole("button", { name: "Tambah Guru BK" }).click();
    await expect(page).toHaveURL("/admin/bk");
    await expect(page.getByTestId("flash-message")).toContainText(
      `Guru BK Guru BK Uji ditambahkan dan bisa login dengan username bk.uji${suffix}.`,
    );
    await expect(page.getByRole("row", { name: new RegExp(`bk.uji${suffix}`) })).toContainText("Aktif");
    await logout(page);

    await login(page, `bk.uji${suffix}`, undefined, "/bk");
    await expect(page.getByRole("heading", { name: "Halo, Guru BK Uji" })).toBeVisible();
  });
});
