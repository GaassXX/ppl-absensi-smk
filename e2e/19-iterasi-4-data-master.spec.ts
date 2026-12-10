// Iterasi 4 langkah 1 (docs/arsip/iterasi-4-langkah-1.md): tahun ajaran, kelas, mapel, riwayat kelas siswa,
// kenaikan kelas, kalender per kelas, salin jadwal, dan kartu persiapan di dashboard (I4-02 s.d. I4-10).
// Tes di file ini berurutan: tahun ajaran berikutnya dibuat di I4-02 lalu dipakai kenaikan kelas.
import { expect, test, type Page } from "@playwright/test";
import { academicYearName, formatDay, shiftDate, startYearOf } from "../src/lib/academic";
import { db, ensureClass, ensureStudent, field, insertSchedule, login, loginAdmin, logout, termOn, today } from "./helpers";

test.describe.configure({ mode: "serial" });

// Rombel 95-98 hanya dipakai di sini, supaya usulan kenaikan (tingkat berikutnya, jurusan dan rombel
// yang sama) tidak tertukar dengan kelas tes lain yang memakai rombel 99.
const PROMO = {
  source: "X E2E NAIK",
  target: "XI E2E NAIK",
  students: [
    ["9970001", "Kenaikan 1"],
    ["9970002", "Kenaikan 2"],
    ["9970003", "Kenaikan 3"],
  ],
} as const;
const GRAD = {
  class: "XII E2E LULUS",
  students: [
    ["9970011", "Lulusan 1"],
    ["9970012", "Lulusan 2"],
  ],
} as const;
const MOVE = { from: "XI E2E PINDAH A", to: "XI E2E PINDAH B", nis: "9970021", name: "Siswa Pindah Kelas" };
// Guru dan kelas khusus agar jadwal yang disalin tidak bentrok dengan jadwal tes lain.
const COPY = { class: "XI E2E SALIN", subject: "Salin Jadwal E2E", teacher: "guru-salin-e2e", teacherName: "Guru Salin E2E" };
const EVENT = "Libur Uji E2E Kelas XI";

let current: { id: number; name: string; start: number; yearStart: string; yearEnd: string; semesterId: number };
let nextName: string;
let moveStudentId: number;

const flash = (page: Page) => page.getByTestId("flash-message");

type EnrollmentRow = { nis: string; class_name: string; year_name: string; joined: string; left_at: string | null };

/** Riwayat kelas siswa, urut NIS lalu tanggal masuk. */
function enrollmentsOf(nis: readonly string[]) {
  return db<EnrollmentRow>(
    `SELECT s.nis, c.name AS class_name, y.name AS year_name,
            to_char(e.joined_at, 'YYYY-MM-DD') AS joined, to_char(e.left_at, 'YYYY-MM-DD') AS left_at
     FROM class_enrollments e
     JOIN students s ON s.id = e.student_id
     JOIN classes c ON c.id = e.class_id
     JOIN academic_years y ON y.id = c.academic_year_id
     WHERE s.nis = ANY($1::text[])
     ORDER BY s.nis, e.joined_at`,
    [nis],
  );
}

test.beforeAll(async () => {
  const term = await termOn(today());
  const [year] = await db<{ name: string }>("SELECT name FROM academic_years WHERE id = $1", [term.yearId]);
  const start = startYearOf(year.name)!;
  current = {
    id: term.yearId,
    name: year.name,
    start,
    yearStart: term.yearStart,
    yearEnd: term.yearEnd,
    semesterId: term.semesterId,
  };
  nextName = academicYearName(start + 1);

  const promoSource = await ensureClass(PROMO.source, { grade: 10, section: 98 });
  await ensureClass(PROMO.target, { grade: 11, section: 98 });
  for (const [nis, name] of PROMO.students) await ensureStudent(nis, name, promoSource);

  const grad = await ensureClass(GRAD.class, { grade: 12, section: 98 });
  for (const [nis, name] of GRAD.students) await ensureStudent(nis, name, grad);

  const moveFrom = await ensureClass(MOVE.from, { grade: 11, section: 97 });
  await ensureClass(MOVE.to, { grade: 11, section: 96 });
  moveStudentId = await ensureStudent(MOVE.nis, MOVE.name, moveFrom);

  const copyClass = await ensureClass(COPY.class, { grade: 11, section: 95 });
  await db(
    `INSERT INTO users (username, password_hash, role) SELECT $1::text, password_hash, 'TEACHER' FROM users WHERE username = 'admin'
     ON CONFLICT (username) DO NOTHING`,
    [COPY.teacher],
  );
  await db(
    `INSERT INTO teachers (user_id, nip, name) SELECT id, '199912312024121099', $2::text FROM users WHERE username = $1::text
     ON CONFLICT (user_id) DO NOTHING`,
    [COPY.teacher, COPY.teacherName],
  );
  const [existing] = await db("SELECT 1 FROM schedules WHERE class_id = $1", [copyClass]);
  if (!existing)
    await insertSchedule({
      classId: copyClass,
      subject: COPY.subject,
      day: 1,
      start: "13:00",
      end: "14:00",
      teacher: COPY.teacher,
    });
});

test("I4-10 dashboard menampilkan langkah persiapan tahun ajaran yang belum selesai", async ({ page }) => {
  await loginAdmin(page);
  const card = page.getByTestId("setup-checklist");
  // Mendekati akhir tahun ajaran (60 hari), kartu berganti ke persiapan tahun ajaran berikutnya.
  const nearEnd = current.yearEnd <= shiftDate(today(), 60);
  await expect(card.getByRole("heading", { name: `Persiapan tahun ajaran ${nearEnd ? nextName : current.name}` })).toBeVisible();
  await expect(card.getByTestId("setup-progress")).toHaveText(/^\d dari 7 selesai$/);
  // Kartu ringkas: daftar langkah tersembunyi sampai "Lihat rincian" dibuka.
  await expect(card.getByTestId("setup-step-majors")).toHaveCount(0);
  await card.getByRole("button", { name: "Lihat rincian" }).click();
  await expect(card.getByTestId("setup-step-majors")).toContainText("Selesai");

  if (nearEnd) {
    await expect(card.getByTestId("setup-next")).toContainText(`Tambah tahun ajaran ${nextName}`);
    await card
      .getByTestId("setup-step-year")
      .getByRole("link", { name: `Tambah tahun ajaran ${nextName}` })
      .click();
    await expect(page).toHaveURL("/admin/tahun-ajaran/baru");
  } else {
    // Kelas tes di file ini belum punya wali kelas.
    await expect(card.getByTestId("setup-next")).toContainText("Atur wali kelas");
    const classes = card.getByTestId("setup-step-classes");
    await expect(classes).toContainText("kelas belum punya wali kelas");
    await classes.getByRole("link", { name: "Atur wali kelas" }).click();
    await expect(page).toHaveURL(`/admin/kelas?tahun=${current.id}`);
  }
});

test("I4-02 tambah tahun ajaran berikutnya; rentang yang bertabrakan ditolak", async ({ page }) => {
  await loginAdmin(page);
  await expect(page.getByTestId("semester-context").filter({ visible: true })).toContainText(current.name);

  await page.goto("/admin/tahun-ajaran/baru");
  await field(page, "Tahun mulai").selectOption(String(current.start + 1));
  // Nama dan usulan tanggal mengikuti tahun mulai.
  await expect(page.getByTestId("year-name")).toHaveText(nextName);
  await expect(field(page, "Berlaku dari")).toHaveValue(`${current.start + 1}-07-01`);
  await expect(field(page, "Sampai")).toHaveValue(`${current.start + 2}-06-30`);
  await page.getByRole("button", { name: "Tambah tahun ajaran" }).click();

  await expect(page).toHaveURL("/admin/tahun-ajaran");
  await expect(flash(page)).toContainText(`Tahun ajaran ${nextName} ditambahkan.`);
  await expect(flash(page)).toContainText("Langkah berikutnya: tambahkan kelas untuk tahun ajaran ini.");
  await expect(page.getByTestId(`year-${nextName}`)).toContainText("Belum ada kelas, tambahkan");
  await expect(page.getByTestId(`year-${current.name}`)).toContainText("Berjalan");

  await page.goto("/admin/tahun-ajaran/baru");
  await field(page, "Tahun mulai").selectOption(String(current.start + 2));
  await field(page, "Berlaku dari").fill(`${current.start + 2}-06-01`);
  await page.getByRole("button", { name: "Tambah tahun ajaran" }).click();
  await expect(page.getByText(`Bentrok dengan tahun ajaran ${nextName}`)).toBeVisible();
  await expect(page).toHaveURL("/admin/tahun-ajaran/baru");
});

test("I4-03 tambah kelas: nama terisi otomatis, kelas kembar ditolak dengan usulan nomor rombel", async ({ page }) => {
  await loginAdmin(page);
  const fillClass = async () => {
    await page.goto("/admin/kelas/baru");
    await expect(field(page, "Tahun ajaran").locator("option:checked")).toHaveText(`${current.name} (berjalan)`);
    await field(page, "Tingkat").selectOption({ label: "XII" });
    await field(page, "Jurusan").selectOption({ label: "TKJ - Teknik Komputer dan Jaringan" });
    await field(page, "Nomor rombel").fill("7");
    await expect(field(page, "Nama kelas")).toHaveValue("XII TKJ 7");
    await page.getByRole("button", { name: "Tambah kelas" }).click();
  };

  await fillClass();
  await expect(page).toHaveURL(`/admin/kelas?tahun=${current.id}`);
  await expect(flash(page)).toContainText(`Kelas XII TKJ 7 (tahun ajaran ${current.name}) ditambahkan, belum ada wali kelas.`);

  await fillClass();
  await expect(
    page.getByText(
      `Kelas XII TKJ 7 sudah ada di tahun ajaran ${current.name}. Nomor rombel berikutnya yang belum dipakai: 8 (XII TKJ 8).`,
    ),
  ).toBeVisible();
});

test("I4-04 mapel: nama kembar ditolak walau beda spasi dan huruf besar", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/mapel/baru");
  await field(page, "Nama mata pelajaran").fill("basis  DATA");
  await page.getByRole("button", { name: "Tambah mapel" }).click();
  await expect(page.getByText('Mapel "Basis Data" sudah ada.')).toBeVisible();

  await field(page, "Nama mata pelajaran").fill("Produk Kreatif E2E");
  await field(page, "Kelompok").selectOption({ label: "Kejuruan" });
  await page.getByRole("button", { name: "Tambah mapel" }).click();
  await expect(page).toHaveURL("/admin/mapel");
  await expect(flash(page)).toContainText("Mapel Produk Kreatif E2E (Kejuruan) ditambahkan dan bisa dipilih di form jadwal.");
});

test("I4-05 pindah kelas, pindah sekolah, lalu dikembalikan Aktif", async ({ page }) => {
  test.skip(today() === current.yearStart, "Pindah kelas di hari pertama tahun ajaran dianggap perbaikan kelas, bukan pindah.");
  await loginAdmin(page);
  await page.goto(`/admin/siswa/${moveStudentId}`);

  // Pindah kelas: konfirmasi menyebut akibatnya sebelum disimpan.
  await field(page, "Kelas tujuan").selectOption({ label: MOVE.to });
  await expect(field(page, "Mulai tanggal")).toHaveValue(today());
  await page.getByRole("button", { name: "Pindahkan kelas" }).click();
  const moveDialog = page.getByRole("alertdialog");
  await expect(moveDialog).toContainText(`${MOVE.name} terdaftar di ${MOVE.to}.`);
  await expect(moveDialog).toContainText(`Kehadiran sebelum tanggal itu tetap tercatat di ${MOVE.from}.`);
  await moveDialog.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(page.getByRole("alert").filter({ hasText: `terdaftar di ${MOVE.to}.` })).toContainText(
    `Kehadiran sebelum tanggal itu tetap tercatat di ${MOVE.from}.`,
  );

  const history = page.getByRole("region", { name: "Riwayat kelas" });
  await expect(history.getByRole("row", { name: new RegExp(MOVE.to) })).toContainText("Sekarang");
  await expect(history.getByRole("row", { name: new RegExp(MOVE.from) })).toContainText(formatDay(shiftDate(today(), -1)));

  // Pindah sekolah: riwayat kelas ditutup dan akun dinonaktifkan sekaligus.
  const exit = page.getByRole("region", { name: "Pindah sekolah, keluar, atau lulus" });
  await exit.getByLabel("Status", { exact: true }).selectOption({ label: "Pindah sekolah" });
  await expect(exit.getByLabel("Hari terakhir di sekolah")).toHaveValue(today());
  await exit.getByRole("button", { name: "Simpan status" }).click();
  const exitDialog = page.getByRole("alertdialog");
  await expect(exitDialog).toContainText(`Riwayat kelas ${MOVE.to} ditutup pada tanggal itu dan akun login dinonaktifkan.`);
  await exitDialog.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(flash(page)).toContainText(
    `${MOVE.name} tercatat Pindah sekolah dengan hari terakhir ${formatDay(today())}. Akun login dinonaktifkan.`,
  );
  await expect(page.getByRole("heading", { name: "Status: Pindah sekolah" })).toBeVisible();

  // Daftar siswa default hanya menampilkan siswa aktif; yang pindah tetap bisa dicari lewat filter status.
  await page.goto(`/admin/siswa?q=${MOVE.nis}`);
  await expect(page.getByRole("row", { name: new RegExp(MOVE.name) })).toHaveCount(0);
  await page.goto(`/admin/siswa?q=${MOVE.nis}&status=PINDAH`);
  await expect(page.getByRole("row", { name: new RegExp(MOVE.name) })).toContainText("Pindah sekolah");

  await logout(page);
  await login(page, MOVE.nis);
  await expect(page.getByText("Akun Anda dinonaktifkan. Hubungi Admin TU.")).toBeVisible();

  // Salah input: kembalikan ke Aktif, akun bisa dipakai lagi.
  await loginAdmin(page);
  await page.goto(`/admin/siswa/${moveStudentId}`);
  await page.getByRole("button", { name: "Kembalikan status Aktif" }).click();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(flash(page)).toContainText(`${MOVE.name} kembali berstatus Aktif dan bisa login.`);
  await logout(page);
  await login(page, MOVE.nis, undefined, "/siswa");
});

test("I4-06 kenaikan kelas: salin kelas, naik dan tinggal kelas, lalu dibatalkan", async ({ page }) => {
  const nis = PROMO.students.map(([n]) => n);
  await loginAdmin(page);
  await page.goto("/admin/kelas/kenaikan");

  // Tahun ajaran tujuan belum punya kelas: salin daftar kelasnya dulu.
  const noTarget = page.getByTestId("promotion-no-target-classes");
  await expect(noTarget).toContainText(`Tahun ajaran ${nextName} belum punya kelas`);
  await noTarget.getByRole("button", { name: new RegExp(`^Salin \\d+ kelas dari ${current.name}$`) }).click();
  await noTarget.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(flash(page)).toContainText(`kelas disalin dari ${current.name} ke ${nextName}. Sekarang naikkan siswa per kelas.`);

  const row = page.getByTestId(`promotion-row-${PROMO.source}`);
  await expect(row).toContainText(PROMO.target);
  await expect(row).toContainText("Belum diproses");
  await row.getByRole("link", { name: /Proses/ }).click();
  await expect(page.getByRole("heading", { name: `Kenaikan ${PROMO.source}` })).toBeVisible();

  // Usulan tujuan: tingkat berikutnya, jurusan dan rombel sama. Yang tinggal kelas: kelas setingkat.
  await expect(field(page, "Kelas tujuan untuk siswa yang naik").locator("option:checked")).toHaveText(PROMO.target);
  await page.getByRole("checkbox", { name: /Kenaikan 3/ }).uncheck();
  await expect(page.getByLabel(`Kelas Kenaikan 3 di tahun ajaran ${nextName}`).locator("option:checked")).toHaveText(
    PROMO.source,
  );
  await expect(page.getByTestId("promotion-preview")).toContainText(
    `${PROMO.source} → ${PROMO.target}: 2 siswa naik, 1 tinggal kelas.`,
  );

  await page.getByRole("button", { name: `Simpan kenaikan ${PROMO.source}` }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(`2 siswa naik ke ${PROMO.target}.`);
  await expect(dialog).toContainText(`Kenaikan 3 tinggal di ${PROMO.source}.`);
  await dialog.getByRole("button", { name: "Ya, lanjutkan" }).click();

  await expect(page).toHaveURL(new RegExp(`/admin/kelas/kenaikan\\?dari=${current.id}&ke=\\d+$`));
  await expect(flash(page)).toContainText(`${PROMO.source} → ${PROMO.target}: 2 siswa naik, 1 tinggal kelas.`);
  await expect(row).toContainText("2 naik · 1 tinggal kelas");

  // Kelas lama ditutup di hari terakhir tahun ajaran; kelas baru berlaku mulai tahun ajaran berikutnya.
  const nextStart = `${current.start + 1}-07-01`;
  const oldRow = (n: string) => ({
    nis: n,
    class_name: PROMO.source,
    year_name: current.name,
    joined: current.yearStart,
    left_at: current.yearEnd,
  });
  expect(await enrollmentsOf(nis)).toEqual([
    oldRow(nis[0]),
    { nis: nis[0], class_name: PROMO.target, year_name: nextName, joined: nextStart, left_at: null },
    oldRow(nis[1]),
    { nis: nis[1], class_name: PROMO.target, year_name: nextName, joined: nextStart, left_at: null },
    oldRow(nis[2]),
    { nis: nis[2], class_name: PROMO.source, year_name: nextName, joined: nextStart, left_at: null },
  ]);

  // Salah proses: bisa dibatalkan sekaligus selama tahun ajaran tujuan belum dimulai.
  await row.getByRole("link", { name: /Lihat/ }).click();
  await expect(page.getByRole("heading", { name: "Sudah diproses (3)" })).toBeVisible();
  await page.getByRole("button", { name: `Batalkan kenaikan ${PROMO.source}` }).click();
  await expect(
    page.getByText(`3 siswa dikembalikan ke ${PROMO.source} (${current.name}) dan kelasnya di ${nextName} dihapus. Lanjutkan?`),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(flash(page)).toContainText(
    `Kenaikan ${PROMO.source} dibatalkan. 3 siswa kembali tercatat di ${PROMO.source} (${current.name}).`,
  );
  await expect(row).toContainText("Belum diproses");
  expect(await enrollmentsOf(nis)).toEqual(nis.map((n) => ({ ...oldRow(n), left_at: null })));
});

test("I4-06 kelulusan kelas XII menonaktifkan akun siswa, dan bisa dibatalkan", async ({ page }) => {
  const nis = GRAD.students.map(([n]) => n);
  const statuses = () =>
    db<{ nis: string; status: string; is_active: boolean }>(
      "SELECT s.nis, s.status, u.is_active FROM students s JOIN users u ON u.id = s.user_id WHERE s.nis = ANY($1::text[]) ORDER BY s.nis",
      [nis],
    );
  await loginAdmin(page);
  await page.goto("/admin/kelas/kenaikan");
  const row = page.getByTestId(`promotion-row-${GRAD.class}`);
  await expect(row).toContainText("Lulus");
  await row.getByRole("link", { name: /Proses/ }).click();

  await expect(field(page, "Kelas tujuan untuk siswa yang naik").locator("option:checked")).toHaveText(
    "Lulus (tidak ada kelas tujuan)",
  );
  await expect(page.getByTestId("promotion-preview")).toContainText(`${GRAD.class}: 2 siswa lulus.`);
  await page.getByRole("button", { name: `Simpan kenaikan ${GRAD.class}` }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("2 siswa lulus. Akun login mereka dinonaktifkan.");
  await dialog.getByRole("button", { name: "Ya, lanjutkan" }).click();

  await expect(flash(page)).toContainText(`${GRAD.class}: 2 siswa lulus. Akun login siswa yang lulus dinonaktifkan.`);
  await expect(row).toContainText("2 lulus");
  expect(await statuses()).toEqual(nis.map((n) => ({ nis: n, status: "LULUS", is_active: false })));

  await row.getByRole("link", { name: /Lihat/ }).click();
  await page.getByRole("button", { name: `Batalkan kenaikan ${GRAD.class}` }).click();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(flash(page)).toContainText(
    `Kenaikan ${GRAD.class} dibatalkan. 2 siswa kembali tercatat di ${GRAD.class} (${current.name}).`,
  );
  expect(await statuses()).toEqual(nis.map((n) => ({ nis: n, status: "AKTIF", is_active: true })));
});

test("I4-08 libur untuk semua kelas XI lewat tombol cepat, lalu dihapus", async ({ page }) => {
  const day = shiftDate(current.yearEnd, -30);
  const gradeXI = await db<{ name: string }>("SELECT name FROM classes WHERE academic_year_id = $1 AND grade = 11", [current.id]);
  await loginAdmin(page);
  await page.goto("/admin/kalender/baru");
  await field(page, "Nama").fill(EVENT);
  await field(page, "Dari tanggal").fill(day);
  // Melewati akhir tahun ajaran: kelas tahun ini tidak berlaku lagi di tahun berikutnya.
  await field(page, "Sampai tanggal").fill(shiftDate(current.yearEnd, 1));

  const summary = page.getByTestId("class-picker-summary");
  await expect(summary).toContainText("Berlaku untuk semua kelas.");
  await page.getByRole("button", { name: "Semua kelas XI", exact: true }).click();
  await expect(summary).toContainText(`Berlaku untuk ${gradeXI.length} kelas:`);
  await expect(summary).toContainText(MOVE.from);
  await expect(page.getByRole("button", { name: "Lepas kelas XI", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Tambah ke kalender" }).click();
  await expect(page.getByText("Pisahkan menjadi dua entri.")).toBeVisible();
  await expect(summary).toContainText(`Berlaku untuk ${gradeXI.length} kelas:`);
  await field(page, "Sampai tanggal").fill(day);
  await page.getByRole("button", { name: "Tambah ke kalender" }).click();

  await expect(page).toHaveURL("/admin/kalender");
  await expect(flash(page)).toContainText(`Libur "${EVENT}" ditambahkan: ${formatDay(day)} sampai ${formatDay(day)}, kelas `);
  const row = page.getByRole("row", { name: new RegExp(EVENT) });
  await expect(row).toContainText("XI RPL 1");
  await expect(row).not.toContainText("X RPL 1");

  await row.getByRole("link", { name: EVENT }).click();
  await page.getByRole("button", { name: "Hapus dari kalender" }).click();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(flash(page)).toContainText(`"${EVENT}" dihapus dari kalender.`);
  await expect(page.getByRole("row", { name: new RegExp(EVENT) })).toHaveCount(0);
});

test("I4-07 salin jadwal ke semester lain, lalu satu jadwal dinonaktifkan", async ({ page }) => {
  const [other] = await db<{ id: number }>("SELECT id FROM semesters WHERE academic_year_id = $1 AND id <> $2", [
    current.id,
    current.semesterId,
  ]);
  const copyHref = `/admin/jadwal/salin?dari=${current.semesterId}&ke=${other.id}`;
  const scheduleRow = (page: Page) => page.getByRole("row", { name: new RegExp(COPY.subject) });
  await loginAdmin(page);
  await page.goto(copyHref);

  // Pratinjau dulu, lalu konfirmasi.
  await expect(scheduleRow(page)).toContainText("Akan disalin");
  const summary = page.getByTestId("copy-summary");
  const copy = summary.getByRole("button", { name: /^Salin \d+ jadwal$/ });
  const count = Number(/\d+/.exec((await copy.textContent()) ?? "")![0]);
  await copy.click();
  await summary.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(page).toHaveURL(`/admin/jadwal?semester=${other.id}`);
  await expect(flash(page)).toContainText(`${count} jadwal disalin dari Semester`);

  // Menyalin lagi tidak menggandakan jadwal yang sudah ada.
  await page.goto(copyHref);
  await expect(scheduleRow(page)).toContainText("Tidak disalin: Sudah ada di semester tujuan.");

  await page.goto(`/admin/jadwal?semester=${other.id}&kelas=${encodeURIComponent(COPY.class)}`);
  await scheduleRow(page).getByRole("link", { name: "Ubah" }).click();
  await page.getByRole("button", { name: "Nonaktifkan jadwal" }).click();
  await page.getByRole("button", { name: "Ya, lanjutkan" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/jadwal\\?semester=${other.id}&kelas=XI(%20|\\+)E2E(%20|\\+)SALIN$`));
  await expect(flash(page)).toContainText(`Jadwal ${COPY.subject} ${COPY.class}, Senin 13:00-14:00 dinonaktifkan.`);
  await expect(scheduleRow(page)).toContainText("Nonaktif");
});
