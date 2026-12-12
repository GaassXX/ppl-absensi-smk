// Permintaan 13 Desember 2026: batas terlambat dari jam mulai pelajaran (D-24), aturan absen selesai di Pengaturan,
// guru mapel melihat dan menandai izin yang tidak jelas (D-25), dan aturan dispensasi di halaman Dispensasi.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { expect, test, type Browser } from "@playwright/test";
import { E2E_UPLOAD_DIR } from "./env";
import {
  SCHOOL,
  absenUrl,
  clearClassData,
  db,
  ensureClass,
  ensureLiveSchedule,
  ensureStudent,
  insertLeave,
  insertSchedule,
  insertSession,
  jakartaNow,
  login,
  loginAdmin,
  logout,
  setLessonWindow,
  today,
  tooCloseToMidnight,
} from "./helpers";

test.skip(tooCloseToMidnight(), "Tes absensi butuh jam pelajaran di hari yang sama; jalankan di luar 22:50-00:20 WIB.");

const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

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

/** Jadwal baru tanpa sesi lama, supaya tes bisa diulang. */
async function freshSchedule(className: string, subject: string, nis: string[], prefix: string) {
  const scheduleId = await ensureLiveSchedule(className, subject, nis, prefix);
  await db("DELETE FROM attendance WHERE session_id IN (SELECT id FROM attendance_sessions WHERE schedule_id = $1)", [
    scheduleId,
  ]);
  await db("DELETE FROM attendance_sessions WHERE schedule_id = $1", [scheduleId]);
  return scheduleId;
}

test("P-01 sesi dibuka sebelum pelajaran dimulai: siswa yang absen sebelum jam mulai tetap Hadir (D-24)", async ({
  browser,
  page,
}) => {
  const nis = "9913001";
  const scheduleId = await freshSchedule("XII E2E BATAS", "Uji Batas Terlambat", [nis], "Siswa Batas");
  // Pelajaran mulai 10 menit lagi; guru sudah membuka sesi sekarang.
  const { minutes } = jakartaNow();
  await setLessonWindow(scheduleId, 10, 70);
  const sessionId = await insertSession(scheduleId, { token: randomUUID(), expiresAt: "now() + interval '80 minutes'" });
  const [{ qr_token }] = await db<{ qr_token: string }>("SELECT qr_token FROM attendance_sessions WHERE id = $1", [sessionId]);

  const student = await studentPage(browser, nis);
  await student.goto(absenUrl(sessionId, qr_token));
  await expect(student.getByTestId("attendance-status")).toContainText("Status: Hadir");

  // Halaman guru: batas tepat waktu 5 menit setelah jam mulai pelajaran, bukan 5 menit setelah sesi dibuka.
  await login(page, "guru1", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);
  await expect(page.getByText(`tepat waktu sampai ${hhmm(minutes + 15)}`)).toBeVisible();
  await expect(page.getByText(`5 menit setelah pelajaran dimulai pukul ${hhmm(minutes + 10)}`)).toBeVisible();
});

test("P-02 Admin TU mengatur kapan absen selesai dibuka dan ditutup", async ({ page }) => {
  const scheduleId = await freshSchedule("XII E2E SELESAI", "Uji Atur Absen Selesai", ["9913002"], "Siswa Selesai");
  // Pelajaran 60 menit: mulai 10 menit lalu, selesai 50 menit lagi.
  const { minutes } = jakartaNow();
  await setLessonWindow(scheduleId, -10, 50);
  try {
    await loginAdmin(page);
    await page.goto("/admin/pengaturan");
    await page.getByLabel("Dibuka setelah (% pelajaran)").fill("50");
    await page.getByLabel("Ditutup setelah selesai (menit)").fill("5");
    await page.getByRole("button", { name: "Simpan aturan absen selesai" }).click();
    await expect(page.getByText("Aturan absen selesai disimpan.")).toBeVisible();
    await expect(page.getByTestId("checkout-examples")).toContainText("Pelajaran 90 menit: absen selesai dibuka di menit ke-45");
    await logout(page);

    // Sesi baru memakai aturan itu: dibuka di menit ke-30 dari 60, ditutup 5 menit setelah selesai.
    await login(page, "guru1", undefined, "/guru");
    const card = page.locator("[data-slot=card]", { hasText: "Uji Atur Absen Selesai" });
    await card.getByRole("button", { name: "Buka sesi absensi" }).click();
    await expect(page).toHaveURL(/\/guru\/sesi\/\d+$/);
    await expect(page.getByText(`${hhmm(minutes + 20)}-${hhmm(minutes + 55)}`)).toBeVisible();
  } finally {
    await db("DELETE FROM app_settings WHERE key = 'checkout'");
  }
});

test("P-03 guru mapel melihat alasan dan lampiran izin, menandainya tidak jelas, dan wali kelas melihat catatannya (D-25)", async ({
  page,
}) => {
  const nis = "9913003";
  const reason = `P-03 ${randomUUID().slice(0, 8)} acara keluarga`;
  const note = "Tadi pagi siswa terlihat di kantin sekolah";
  const classId = await ensureClass("XII E2E CATATAN");
  // Data tes sebelumnya ikut terhapus, termasuk catatan guru dan lampirannya (ON DELETE CASCADE).
  await clearClassData(classId);
  await ensureClass("XII E2E CATATAN", { homeroom: "guru1" });
  const studentId = await ensureStudent(nis, "Siswa Catatan", classId);
  // guru2 mengajar kelas ini, wali kelasnya guru1.
  const { weekday, minutes } = jakartaNow();
  const scheduleId = await insertSchedule({
    classId,
    subject: "Uji Catatan Izin",
    day: weekday,
    start: hhmm(minutes - 10),
    end: hhmm(Math.min(minutes + 60, 23 * 60 + 59)),
    teacher: "guru2",
  });
  const sessionId = await insertSession(scheduleId, { token: randomUUID(), expiresAt: "now() + interval '70 minutes'" });
  await insertLeave(studentId, { type: "IZIN", from: today(), reason, status: "PENDING" });
  const fileName = `${randomUUID()}.png`;
  // Folder lampiran dihapus global-setup dan baru dibuat aplikasi saat ada unggahan pertama.
  mkdirSync(E2E_UPLOAD_DIR, { recursive: true });
  writeFileSync(path.join(E2E_UPLOAD_DIR, fileName), PNG_1PX);
  await db(
    `INSERT INTO leave_attachments (leave_request_id, file_name, mime_type, size_bytes, uploaded_by)
     SELECT id, $2, 'image/png', $3, created_by FROM leave_requests WHERE reason = $1`,
    [reason, fileName, PNG_1PX.length],
  );

  await login(page, "guru2", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);
  const row = page.getByRole("row", { name: /Siswa Catatan/ });
  await expect(row.getByTestId("roster-leave")).toContainText(`Alasan: ${reason}`);
  await expect(row.getByTestId("attachment-link")).toBeVisible();
  const [{ id: attachmentId }] = await db<{ id: number }>("SELECT id FROM leave_attachments WHERE file_name = $1", [fileName]);
  expect((await page.request.get(`/lampiran/${attachmentId}`)).status()).toBe(200);

  await row.getByRole("button", { name: "Izin tidak jelas?" }).click();
  await row.getByLabel("Apa yang tidak jelas?").fill(note);
  await row.getByRole("button", { name: "Kirim ke wali kelas" }).click();
  await expect(row.getByTestId("leave-concern")).toContainText(`Ditandai tidak jelas oleh Siti Rahmawati: ${note}`);
  await expect(row.getByRole("button", { name: "Ubah catatan" })).toBeVisible();
  await logout(page);

  // Wali kelas melihat catatannya di menu Izin, lalu tetap yang memutuskan.
  await login(page, "guru1", undefined, "/guru");
  await page.goto("/guru/izin");
  const item = page.getByRole("row", { name: /Siswa Catatan/ });
  await expect(item.getByTestId("leave-concern")).toContainText(`Guru mapel Siti Rahmawati menandai tidak jelas: ${note}`);
  await expect(item.getByRole("button", { name: "Tolak" })).toBeVisible();

  await clearClassData(classId);
});

test("P-04 aturan dispensasi tertulis di halaman Dispensasi", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/dispensasi");
  const rules = page.getByTestId("dispensation-rules");
  await expect(rules).toContainText("kegiatan resmi sekolah");
  await expect(rules).toContainText("Langsung berlaku");
  await expect(rules).toContainText("dihitung hadir");
  await expect(rules).toContainText("paling lama 186 hari");
});
