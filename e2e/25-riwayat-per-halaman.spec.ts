// D-31: riwayat kehadiran dibagi per halaman, terbaru di atas. Riwayat per pelajaran dikelompokkan per hari,
// lima hari per halaman. Data tetap di November 2026: satu pelajaran setiap hari sekolah, 2-10 November (7 hari).
import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { clearClassData, db, ensureClass, ensureStudent, insertSchedule, insertSession, loginAdmin } from "./helpers";

test.describe.configure({ mode: "serial" });

const CLASS = "XII HALAMAN";
const DAYS = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-09", "2026-11-10"];
let studentId = 0;

test.beforeAll(async () => {
  const classId = await ensureClass(CLASS, { date: DAYS[0] });
  await clearClassData(classId);
  studentId = await ensureStudent("9925001", "Halaman 1", classId);
  const scheduleId = await insertSchedule({
    classId,
    subject: "Uji Halaman",
    day: 1,
    start: "08:00",
    end: "09:00",
    teacher: "guru2",
    date: DAYS[0],
  });
  for (const day of DAYS) {
    const sessionId = await insertSession(scheduleId, {
      token: randomBytes(32).toString("base64url"),
      openedAt: `'${day} 01:00:00'`,
      expiresAt: `'${day} 02:00:00'`,
      status: "CLOSED",
    });
    await db(`INSERT INTO attendance (session_id, student_id, check_in_at, status) VALUES ($1, $2, $3::timestamp, 'HADIR')`, [
      sessionId,
      studentId,
      `${day} 01:02:00`,
    ]);
  }
});

test("RH-01 riwayat per pelajaran: lima hari per halaman, terbaru di atas", async ({ page }) => {
  await loginAdmin(page);
  await page.goto(`/admin/laporan/siswa/${studentId}?dari=2026-11-01&sampai=2026-11-30`);
  // Ringkasan tetap menghitung semua hari, bukan hanya halaman yang tampil.
  await expect(page.getByTestId("student-summary")).toContainText("Hadir7");

  const days = page.getByTestId("history-day");
  const nav = page.getByRole("navigation", { name: "Halaman riwayat per pelajaran" });
  await expect(days).toHaveCount(5);
  await expect(days.first()).toContainText("Selasa, 10 November 2026");
  await expect(nav).toContainText("Halaman 1 dari 2");
  await expect(nav.getByRole("button", { name: "Lebih baru" })).toBeDisabled();

  await nav.getByRole("button", { name: "Lebih lama" }).click();
  await expect(nav).toContainText("Halaman 2 dari 2");
  await expect(days).toHaveCount(2);
  await expect(days.last()).toContainText("Senin, 2 November 2026");
  await expect(nav.getByRole("button", { name: "Lebih lama" })).toBeDisabled();

  // Periode diganti: kembali ke halaman 1. Lima hari atau kurang: tanpa tombol halaman.
  await page.getByLabel("Dari tanggal").fill("2026-11-04");
  await page.getByRole("button", { name: "Tampilkan" }).click();
  await expect(days).toHaveCount(5);
  await expect(nav).toHaveCount(0);
});
