// D-27 (permintaan 13 Desember 2026): Admin TU mencatat siswa PKL. Selama PKL siswa tidak dihitung alpa, di daftar
// hadir berstatus PKL, dan di rekap tidak dihitung hadir maupun tidak hadir.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  clearClassData,
  db,
  ensureClass,
  ensureStudent,
  insertLeave,
  insertSchedule,
  insertSession,
  login,
  loginAdmin,
  logout,
  today,
  tooCloseToMidnight,
} from "./helpers";

test.skip(tooCloseToMidnight(), "Tes memakai tanggal hari ini dan kemarin; jalankan di luar 22:50-00:20 WIB.");
test.describe.configure({ mode: "serial" });

const CLASS = "XII E2E PKL";
const NIS = ["9914001", "9914002", "9914003", "9914004"];
const PLACE = "PT Uji Coba Mandiri, Bandung";
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

test("K-01 Admin TU mencatat PKL satu kelas sekaligus; siswa yang sudah izin dilewati", async ({ page }) => {
  const classId = await ensureClass(CLASS);
  await clearClassData(classId);
  const ids: number[] = [];
  for (const [i, nis] of NIS.entries()) ids.push(await ensureStudent(nis, `Siswa PKL ${i + 1}`, classId));
  // Siswa 3 sudah punya izin hari ini, jadi dilewati.
  await insertLeave(ids[2], { type: "IZIN", from: today(), reason: "Acara keluarga di luar kota", status: "APPROVED" });

  await loginAdmin(page);
  await page.getByRole("link", { name: "PKL", exact: true }).first().click();
  await expect(page).toHaveURL(/\/admin\/pkl$/);
  await expect(page.getByTestId("pkl-rules")).toContainText("tidak dihitung hadir dan tidak dihitung alpa");

  await page.getByLabel("Kelas").selectOption(CLASS);
  await page.getByRole("button", { name: "Tampilkan siswa" }).click();
  await page.getByRole("button", { name: "Pilih semua" }).click();
  await page.getByLabel(/Siswa PKL 4/).uncheck();
  await page.getByLabel("Mulai PKL").fill(today());
  await page.getByLabel("Selesai PKL").fill(addDays(today(), 90));
  await page.getByLabel("Tempat PKL").fill(PLACE);
  await page.getByRole("button", { name: "Simpan PKL" }).click();

  await expect(page.getByText("PKL dicatat untuk 2 siswa.")).toBeVisible();
  await expect(page.getByText(/1 siswa dilewati .*Siswa PKL 3/)).toBeVisible();
  const rows = page.getByTestId("pkl-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Sedang PKL");
  await expect(rows.first()).toContainText(PLACE);
});

test("K-02 daftar hadir guru dan rekap: siswa PKL berstatus PKL, tidak alpa, dan tidak masuk persentase", async ({ page }) => {
  // Sesi kemarin yang sudah berakhir, supaya tes tidak bergantung jam: siswa tanpa keterangan menjadi tidak hadir.
  // PKL dan izin dari K-01 dimundurkan sehari agar mencakup tanggal sesi.
  const classId = await ensureClass(CLASS);
  const yesterday = addDays(today(), -1);
  await db(
    `UPDATE leave_requests SET date_from = $2::date
     WHERE student_id IN (SELECT student_id FROM class_enrollments WHERE class_id = $1)`,
    [classId, yesterday],
  );
  const weekday = new Date(`${yesterday}T00:00:00Z`).getUTCDay() || 7;
  const scheduleId = await insertSchedule({
    classId,
    subject: "Uji PKL",
    day: weekday,
    start: "10:00",
    end: "11:00",
    date: yesterday,
  });
  // 03:00 UTC = 10:00 WIB.
  const sessionId = await insertSession(scheduleId, {
    token: randomUUID(),
    openedAt: `'${yesterday} 03:00:00'`,
    expiresAt: `'${yesterday} 04:00:00'`,
    status: "CLOSED",
  });

  await login(page, "guru1", undefined, "/guru");
  await page.goto(`/guru/sesi/${sessionId}`);
  await expect(page.getByTestId("roster-summary")).toContainText("PKL: 2");
  const pkl = page.getByRole("row", { name: /Siswa PKL 1/ });
  await expect(pkl).toContainText("PKL");
  await expect(pkl.getByTestId("roster-leave")).toContainText(`Tempat PKL: ${PLACE}`);
  // Data PKL tidak bisa ditandai "izin tidak jelas" dan tidak masuk antrean izin.
  await expect(pkl.getByRole("button", { name: /Izin tidak jelas/ })).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Siswa PKL 4/ })).toContainText("Tidak hadir");
  await logout(page);

  await loginAdmin(page);
  await page.goto("/admin/izin?status=APPROVED");
  await expect(page.getByText(PLACE)).toHaveCount(0);

  await page.goto(`/admin/laporan?kelas=${encodeURIComponent(CLASS)}&dari=${yesterday}&sampai=${yesterday}`);
  await expect(page.getByRole("columnheader", { name: "PKL", exact: true })).toBeVisible();
  // Kolom: NIS, Nama, Hadir, Terlambat, Izin, Sakit, Dispensasi, PKL, Menunggu, Alpa, Tidak selesai, Manual, Kehadiran.
  const cells = (name: string) => page.getByRole("row", { name: new RegExp(name) }).getByRole("cell");
  await expect(cells("Siswa PKL 1").nth(7)).toHaveText("1");
  await expect(cells("Siswa PKL 1").nth(9)).toHaveText("0");
  await expect(cells("Siswa PKL 1").nth(12)).toHaveText("-");
  await expect(cells("Siswa PKL 4").nth(9)).toHaveText("1");
  await expect(cells("Siswa PKL 4").nth(12)).toHaveText("0%");

  // Riwayat siswa PKL menjelaskan kenapa persentasenya kosong.
  await page.getByRole("link", { name: "Siswa PKL 1" }).click();
  await expect(page.getByTestId("pkl-note")).toContainText("1 pelajaran berlangsung saat siswa PKL");
  await expect(page.getByText(`Tempat PKL: ${PLACE}`)).toBeVisible();
  // PKL dicatat tanpa persetujuan, jadi statusnya "Tercatat", bukan "Disetujui".
  await expect(page.getByText("Tercatat", { exact: true })).toBeVisible();
  await expect(page.getByText("Disetujui", { exact: true })).toHaveCount(0);
});

test("K-03 siswa melihat dirinya PKL; Admin TU mengubah tanggal selesai lalu menghapus catatan", async ({ page }) => {
  await login(page, NIS[0], undefined, "/siswa");
  await page.goto("/siswa");
  await expect(page.getByTestId("today-leave")).toContainText("Hari ini Anda tercatat PKL");
  await page.goto("/siswa/izin");
  const item = page.getByTestId("leave-item").filter({ hasText: "PKL" });
  await expect(item).toContainText(`Tempat PKL: ${PLACE}`);
  await expect(item).toContainText("Tercatat");
  await logout(page);

  await loginAdmin(page);
  await page.goto(`/admin/pkl?kelas=${encodeURIComponent(CLASS)}`);
  const row = page.getByTestId("pkl-row").filter({ hasText: "Siswa PKL 1" });
  await row.getByRole("button", { name: "Ubah tanggal selesai" }).click();
  await row.getByLabel("Tanggal selesai baru").fill(addDays(today(), 10));
  await row.getByRole("button", { name: "Simpan" }).click();
  await expect(row.getByText("Tanggal selesai PKL Siswa PKL 1 diubah.")).toBeVisible();
  const [{ date_to }] = await db<{ date_to: string }>(
    `SELECT to_char(l.date_to, 'YYYY-MM-DD') AS date_to FROM leave_requests l JOIN students s ON s.id = l.student_id
     WHERE s.nis = $1 AND l.type = 'PKL'`,
    [NIS[0]],
  );
  expect(date_to).toBe(addDays(today(), 10));

  // Tanggal selesai sebelum tanggal mulai ditolak.
  await row.getByRole("button", { name: "Ubah tanggal selesai" }).click();
  // Tanggal mulai sudah dimundurkan ke kemarin di K-02.
  await row.getByLabel("Tanggal selesai baru").fill(addDays(today(), -2));
  await row.getByRole("button", { name: "Simpan" }).click();
  await expect(row.getByText("Tanggal selesai tidak boleh sebelum tanggal mulai PKL.")).toBeVisible();
  await row.getByRole("button", { name: "Batal" }).click();

  await row.getByRole("button", { name: "Hapus" }).click();
  // Pertanyaan konfirmasi terbaca utuh: tidak memanjang keluar dari tabel.
  const question = row.getByText(/Hapus catatan PKL Siswa PKL 1\?/);
  const [q, table] = [await question.boundingBox(), await page.getByRole("table").boundingBox()];
  expect(q!.x + q!.width).toBeLessThanOrEqual(table!.x + table!.width);
  await page.getByRole("button", { name: /Ya/ }).click();
  await expect(page.getByTestId("pkl-row")).toHaveCount(1);

  await clearClassData(await ensureClass(CLASS));
});
