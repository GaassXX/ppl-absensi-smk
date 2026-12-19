// I4-16: lampiran surat izin dan surat dokter (docs/arsip/iterasi-4-langkah-2-6.md bagian I4-16, keputusan D-05).
import { existsSync, readdirSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { E2E_UPLOAD_DIR } from "./env";
import {
  classId,
  clearClassData,
  db,
  ensureClass,
  ensureStudent,
  field,
  insertLeave,
  insertSchedule,
  jakartaNow,
  login,
  loginAdmin,
  logout,
  termOn,
} from "./helpers";
import { addDays, weekdayOf } from "../src/lib/attendance/report-rules";

test.describe.configure({ mode: "serial" });

const MARK = "E2E LAMPIRAN";
const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");
/** PDF yang menjalankan JavaScript saat dibuka. */
const PDF_SCRIPT = Buffer.from(
  "%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction 2 0 R >> endobj\n2 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n",
);

/** Siswa seed: 2024003 di XI RPL 1 (wali kelas guru1), orang tuanya ortu2. */
const NIS = "2024003";
/** Siswa kelas uji dengan jadwal Senin sampai Jumat, untuk aturan wajib surat dokter. */
const SICK_NIS = "9980001"; // seri 998xxxx khusus berkas ini; 9950001 dipakai berkas 16
const SICK_CLASS = "XII LAMPIRAN";

const storedFiles = () => (existsSync(E2E_UPLOAD_DIR) ? readdirSync(E2E_UPLOAD_DIR) : []);

async function attachmentOf(reason: string) {
  const [row] = await db<{ id: number; file_name: string; mime_type: string; deleted_at: Date | null }>(
    `SELECT a.id, a.file_name, a.mime_type, a.deleted_at FROM leave_attachments a
     JOIN leave_requests l ON l.id = a.leave_request_id WHERE l.reason = $1`,
    [reason],
  );
  return row;
}

async function fillLeave(page: Page, type: "Izin" | "Sakit", from: string, to: string, reason: string) {
  await field(page, "Jenis").selectOption({ label: type });
  await field(page, "Dari tanggal").fill(from);
  await field(page, "Sampai tanggal").fill(to);
  await field(page, "Alasan").fill(reason);
}

/** Foto besar (3000 x 2000 piksel) yang dibuat di browser, untuk menguji pengecilan foto. */
async function bigPhoto(page: Page) {
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 3000;
    canvas.height = 2000;
    const ctx = canvas.getContext("2d")!;
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `hsl(${(i * 37) % 360} 70% 50%)`;
      ctx.fillRect((i * 97) % 3000, (i * 53) % 2000, 300, 200);
    }
    return canvas.toDataURL("image/png");
  });
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

test.beforeAll(async () => {
  await db("DELETE FROM leave_requests WHERE reason LIKE $1", [`${MARK}%`]);
});

test.afterAll(async () => {
  await db("DELETE FROM leave_requests WHERE reason LIKE $1", [`${MARK}%`]);
});

test("L-01 siswa mengajukan izin dengan foto surat; foto besar dikecilkan dulu", async ({ page }) => {
  const reason = `${MARK} acara keluarga di luar kota`;
  const date = addDays(jakartaNow().date, 20);
  await login(page, NIS, undefined, "/siswa");
  await page.goto("/siswa/izin");
  await fillLeave(page, "Izin", date, date, reason);
  const photo = await bigPhoto(page);
  await page.getByLabel("Lampiran surat (opsional)").setInputFiles({ name: "surat.png", mimeType: "image/png", buffer: photo });
  const preview = page.getByTestId("attachment-preview");
  await expect(preview).toContainText("surat.jpg");
  await expect(preview).toContainText("sudah dikecilkan");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Pengajuan terkirim")).toBeVisible();
  await expect(preview).toHaveCount(0);

  const attachment = await attachmentOf(reason);
  expect(attachment.mime_type).toBe("image/jpeg");
  expect(storedFiles()).toContain(attachment.file_name);
  const item = page.getByTestId("leave-item").filter({ hasText: reason });
  await expect(item.getByTestId("attachment-link")).toContainText("Lihat lampiran");

  // Diperbesar di halaman yang sama, lalu ditutup.
  await item.getByTestId("attachment-link").click();
  const dialog = page.getByRole("dialog", { name: "Lampiran surat" });
  await expect(dialog.getByRole("img", { name: "Lampiran surat, ukuran besar" })).toBeVisible();
  await dialog.getByRole("button", { name: "Tutup" }).click();
  await expect(dialog).toBeHidden();
});

test("L-02 lampiran hanya bisa dibuka siswa itu, orang tuanya, wali kelasnya, guru yang mengajar kelasnya, Guru BK, dan Admin TU", async ({
  page,
}) => {
  const reason = `${MARK} acara keluarga di luar kota`;
  const attachment = await attachmentOf(reason);
  const url = `/lampiran/${attachment.id}`;
  const cases: [string, string, number][] = [
    [NIS, "/siswa", 200],
    ["ortu2", "/orang-tua", 200],
    ["guru1", "/guru", 200], // wali kelas XI RPL 1
    ["bk1", "/bk", 200],
    ["admin", "/admin", 200],
    ["2024001", "/siswa", 404], // siswa lain
    ["ortu1", "/orang-tua", 404], // orang tua siswa lain
  ];
  for (const [username, home, status] of cases) {
    await login(page, username, undefined, home);
    const response = await page.request.get(url);
    expect(response.status(), username).toBe(status);
    if (status === 200) {
      expect(response.headers()["content-type"]).toBe("image/jpeg");
      expect(response.headers()["cache-control"]).toContain("no-store");
    }
    await logout(page);
  }

  // Guru mapel (D-25): guru2 bukan wali kelas XI RPL 1, jadi hanya bisa membuka lampiran jika mengajar kelas itu di
  // semester yang memuat tanggal izin. Tanggal izin L-01 bisa jatuh di semester berikutnya, jadi jadwal guru2 di kelas
  // itu dinonaktifkan dulu, lalu diberi satu jadwal uji di semester tanggal izin.
  const xiRpl1 = await classId("XI RPL 1");
  const [{ date_from: leaveDate }] = await db<{ date_from: string }>(
    "SELECT to_char(date_from, 'YYYY-MM-DD') AS date_from FROM leave_requests WHERE reason = $1",
    [reason],
  );
  const paused = await db<{ id: number }>(
    `UPDATE schedules SET is_active = false
     WHERE is_active AND class_id = $1 AND teacher_id = (SELECT t.id FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = 'guru2')
     RETURNING id`,
    [xiRpl1],
  );
  let added: number | null = null;
  try {
    await login(page, "guru2", undefined, "/guru");
    expect((await page.request.get(url)).status(), "guru2 tidak mengajar XI RPL 1").toBe(404);
    added = await insertSchedule({
      classId: xiRpl1,
      subject: "Uji Lampiran Guru Mapel",
      day: 7,
      start: "20:00",
      end: "21:00",
      teacher: "guru2",
      date: leaveDate,
    });
    expect((await page.request.get(url)).status(), "guru2 mengajar XI RPL 1 pada tanggal izin").toBe(200);
    await logout(page);
  } finally {
    if (added) await db("DELETE FROM schedules WHERE id = $1", [added]);
    await db("UPDATE schedules SET is_active = true WHERE id = ANY($1)", [paused.map((r) => r.id)]);
  }
  // Belum login: diarahkan ke halaman login.
  const anonymous = await page.request.get(url, { maxRedirects: 0 });
  expect(anonymous.status()).toBe(303);
});

test("L-03 wali kelas melihat lampiran di halaman konfirmasi izin", async ({ page }) => {
  await login(page, "guru1", undefined, "/guru");
  await page.goto("/guru/izin");
  const row = page.getByRole("row", { name: new RegExp(`${MARK} acara keluarga`) });
  await expect(row.getByRole("img", { name: "Lampiran surat" })).toBeVisible();
  await row.getByTestId("attachment-link").click();
  await expect(page.getByRole("dialog", { name: "Lampiran surat" }).getByRole("img")).toBeVisible();
});

test("L-04 file yang bukan foto atau PDF, dan PDF berisi script, ditolak; file terlalu besar ditolak sebelum dikirim", async ({
  page,
}) => {
  const reason = `${MARK} file palsu`;
  const date = addDays(jakartaNow().date, 22);
  await login(page, NIS, undefined, "/siswa");
  await page.goto("/siswa/izin");
  await fillLeave(page, "Izin", date, date, reason);
  const input = page.getByLabel("Lampiran surat (opsional)");

  await input.setInputFiles({ name: "besar.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(2.5 * 1024 * 1024, PDF) });
  await expect(page.getByText(/Ukuran file 2,5 MB, maksimal 2,0 MB/)).toBeVisible();

  await input.setInputFiles({ name: "surat.jpg", mimeType: "image/jpeg", buffer: Buffer.from("bukan gambar sungguhan") });
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Lampiran harus berupa foto (JPG atau PNG) atau file PDF.")).toBeVisible();

  await input.setInputFiles({ name: "surat.pdf", mimeType: "application/pdf", buffer: PDF_SCRIPT });
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText(/PDF ini berisi script atau file sisipan/)).toBeVisible();
  // Isian lain tidak hilang.
  await expect(field(page, "Alasan")).toHaveValue(reason);
  expect(await db("SELECT 1 FROM leave_requests WHERE reason = $1", [reason])).toHaveLength(0);
});

test("L-05 sakit 5 hari sekolah atau lebih, termasuk perpanjangan, wajib surat dokter", async ({ page }) => {
  // Senin depan (paling cepat 7 hari lagi), supaya Senin sampai Jumat masih dalam batas 30 hari ke depan. Minggu yang
  // melewati pergantian semester dilewati: jadwal uji hanya dibuat di semester hari Senin, jadi hari di semester
  // berikutnya tidak dihitung hari sekolah (misalnya diuji 19 Desember: Senin 28 Desember, Jumat 1 Januari).
  let monday = addDays(jakartaNow().date, 7);
  while (weekdayOf(monday) !== 1 || (await termOn(monday)).semesterId !== (await termOn(addDays(monday, 4))).semesterId) {
    monday = addDays(monday, 1);
  }
  const thursday = addDays(monday, 3);
  const friday = addDays(monday, 4);
  const classId = await ensureClass(SICK_CLASS, { date: monday });
  await clearClassData(classId);
  await ensureStudent(SICK_NIS, "Lampiran Sakit", classId);
  for (let day = 1; day <= 5; day++) {
    await insertSchedule({ classId, subject: "Uji Lampiran", day, start: "07:00", end: "08:30", date: monday });
  }

  await login(page, SICK_NIS, undefined, "/siswa");
  await page.goto("/siswa/izin");
  // Senin sampai Kamis: 4 hari sekolah, lampiran opsional.
  await fillLeave(page, "Sakit", monday, thursday, `${MARK} demam tinggi`);
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Pengajuan terkirim")).toBeVisible();

  // Diperpanjang Jumat tanpa jeda: 4 + 1 = 5 hari sekolah, wajib surat dokter.
  await fillLeave(page, "Sakit", friday, friday, `${MARK} masih demam`);
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Sakit 5 hari sekolah atau lebih wajib melampirkan surat dokter.")).toBeVisible();

  await page
    .getByLabel("Lampiran surat (opsional)")
    .setInputFiles({ name: "surat-dokter.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(page.getByTestId("attachment-preview")).toContainText("surat-dokter.pdf");
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText("Pengajuan terkirim")).toBeVisible();
  const item = page.getByTestId("leave-item").filter({ hasText: `${MARK} masih demam` });
  await expect(item.getByRole("link", { name: "Buka surat (PDF)" })).toBeVisible();
  expect((await attachmentOf(`${MARK} masih demam`)).mime_type).toBe("application/pdf");
});

test("L-06 lampiran disusulkan dan diganti selama belum dikonfirmasi; file lama dihapus", async ({ page }) => {
  const reason = `${MARK} demam tinggi`;
  await login(page, SICK_NIS, undefined, "/siswa");
  await page.goto("/siswa/izin");
  const item = page.getByTestId("leave-item").filter({ hasText: reason });

  // Pengajuan yang bertumpang tindih ditolak dulu, supaya ada pesan merah di form pengajuan.
  const [{ date }] = await db<{ date: string }>(
    "SELECT to_char(date_from, 'YYYY-MM-DD') AS date FROM leave_requests WHERE reason = $1",
    [reason],
  );
  await fillLeave(page, "Izin", date, date, `${MARK} bertumpang tindih`);
  await page.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(page.getByText(/Sudah ada pengajuan lain/)).toBeVisible();

  await item.getByRole("button", { name: "Tambah lampiran" }).click();
  await item.getByLabel("Lampiran surat").setInputFiles({ name: "surat.png", mimeType: "image/png", buffer: PNG_1PX });
  await item.getByRole("button", { name: "Kirim lampiran" }).click();
  await expect(page.getByText("Lampiran ditambahkan.")).toBeVisible();
  // Pesan merah dari form pengajuan sudah usang setelah lampiran terkirim (catatan uji 7 Desember 2026).
  await expect(page.getByText(/Sudah ada pengajuan lain/)).toHaveCount(0);
  const first = await attachmentOf(reason);
  expect(first.mime_type).toBe("image/png");
  await expect(item.getByTestId("attachment-link")).toBeVisible();

  await item.getByRole("button", { name: "Tutup" }).click();
  await item.getByRole("button", { name: "Ganti lampiran" }).click();
  await item.getByLabel("Ganti lampiran").setInputFiles({ name: "surat-dokter.pdf", mimeType: "application/pdf", buffer: PDF });
  await item.getByRole("button", { name: "Kirim lampiran" }).click();
  await expect(page.getByText("Lampiran diganti.")).toBeVisible();
  const second = await attachmentOf(reason);
  expect(second.id).toBe(first.id);
  expect(second.mime_type).toBe("application/pdf");
  expect(storedFiles()).toContain(second.file_name);
  expect(storedFiles()).not.toContain(first.file_name);

  // Setelah dikonfirmasi, lampiran tidak bisa diubah lagi.
  await db("UPDATE leave_requests SET status = 'APPROVED' WHERE reason = $1", [reason]);
  await page.reload();
  await expect(item.getByRole("button", { name: "Ganti lampiran" })).toHaveCount(0);
});

test("L-07 pengajuan yang dibatalkan ikut menghapus lampirannya", async ({ page }) => {
  const reason = `${MARK} masih demam`;
  const { file_name } = await attachmentOf(reason);
  await login(page, SICK_NIS, undefined, "/siswa");
  await page.goto("/siswa/izin");
  const item = page.getByTestId("leave-item").filter({ hasText: reason });
  await item.getByRole("button", { name: "Batalkan" }).click();
  await item.getByRole("button", { name: "Ya, lanjutkan" }).click();
  // Pesan berhasil ada di dalam kartu pengajuan, yang hilang setelah dibatalkan.
  await expect(item).toHaveCount(0);
  expect(storedFiles()).not.toContain(file_name);
  expect(await db("SELECT 1 FROM leave_attachments WHERE file_name = $1", [file_name])).toHaveLength(0);
});

test("L-08 Admin TU membersihkan lampiran yang masa simpannya habis dan file tanpa data", async ({ page }) => {
  const reason = `${MARK} izin lama`;
  await termOn("2020-10-01"); // semester Ganjil dan Genap 2020/2021
  const [student] = await db<{ id: number; user_id: number }>("SELECT id, user_id FROM students WHERE nis = $1", [NIS]);
  await insertLeave(student.id, { type: "IZIN", from: "2020-10-01", reason, status: "APPROVED" });
  const expiredName = `${randomUUID()}.pdf`;
  const orphanName = `${randomUUID()}.jpg`;
  writeFileSync(path.join(E2E_UPLOAD_DIR, expiredName), PDF);
  writeFileSync(path.join(E2E_UPLOAD_DIR, orphanName), PNG_1PX);
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
  utimesSync(path.join(E2E_UPLOAD_DIR, orphanName), twoHoursAgo, twoHoursAgo);
  await db(
    `INSERT INTO leave_attachments (leave_request_id, file_name, mime_type, size_bytes, uploaded_by)
     SELECT id, $2, 'application/pdf', $3, created_by FROM leave_requests WHERE reason = $1`,
    [reason, expiredName, PDF.length],
  );
  // Lampiran dari L-01 masih dalam masa simpan.
  const current = await attachmentOf(`${MARK} acara keluarga di luar kota`);

  await loginAdmin(page);
  await page.goto("/admin/pengaturan");
  const storage = page.getByTestId("attachment-storage");
  await expect(storage).toContainText("lampiran tersimpan");
  await storage.getByRole("button", { name: "Bersihkan sekarang" }).click();
  await storage.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(storage.getByText(/Pembersihan selesai/)).toBeVisible();

  expect(storedFiles()).not.toContain(expiredName);
  expect(storedFiles()).not.toContain(orphanName);
  expect(storedFiles()).toContain(current.file_name);
  expect((await attachmentOf(reason)).deleted_at).not.toBeNull();
  expect(await db("SELECT 1 FROM audit_logs WHERE action = 'LEAVE_ATTACHMENT_CLEANUP' AND user_id IS NOT NULL")).not.toHaveLength(
    0,
  );
  await logout(page);

  // Data izinnya tetap ada, dengan keterangan bahwa lampirannya sudah dihapus.
  await login(page, NIS, undefined, "/siswa");
  await page.goto("/siswa/izin");
  await expect(page.getByTestId("leave-item").filter({ hasText: reason }).getByTestId("attachment-deleted")).toBeVisible();
});

test("L-09 Admin TU mengubah aturan lampiran", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/pengaturan");
  try {
    await field(page, "Surat dokter wajib jika sakit (hari sekolah)").fill("6");
    await field(page, "Masa simpan lampiran (semester)").fill("2");
    await page.getByRole("button", { name: "Simpan aturan lampiran" }).click();
    await expect(page.getByText("Aturan lampiran disimpan.")).toBeVisible();
    const [setting] = await db<{ value: unknown }>("SELECT value FROM app_settings WHERE key = 'attachment'");
    expect(setting.value).toEqual({ sickNoteMinDays: 6, keepSemesters: 2 });
  } finally {
    await db("DELETE FROM app_settings WHERE key = 'attachment'");
  }
});
