import { expect, type Page } from "@playwright/test";
import { Client } from "pg";
import { E2E_DATABASE_URL, PASSWORD } from "./env";

/** Login lewat form, lalu menunggu sampai halaman awal peran terbuka. */
export async function login(page: Page, username: string, password = PASSWORD, expectedPath?: string) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  // `exact`: tombol mata di sebelahnya berlabel "Tampilkan password".
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
  if (expectedPath) await expect(page).toHaveURL(expectedPath);
}

export const loginAdmin = (page: Page) => login(page, "admin", PASSWORD, "/admin");

export async function logout(page: Page) {
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL("/login");
}

/** Menjalankan query ke database E2E untuk memeriksa hasil di database. */
export async function db<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    const result = await client.query(sql, params);
    return result.rows as T[];
  } finally {
    await client.end();
  }
}

/** Angka unik untuk data uji, agar tes bisa diulang tanpa bentrok. */
export function uniqueDigits(length = 6) {
  return String(Date.now()).slice(-length);
}

/**
 * Field form berdasarkan label persis yang sedang terlihat.
 * Next.js 16 menyimpan halaman sebelumnya tersembunyi di DOM (untuk tombol Back),
 * sehingga label yang sama bisa muncul dua kali; yang tersembunyi diabaikan.
 */
export function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true }).filter({ visible: true });
}

/** Mengisi jam di form jadwal (PU-13): dropdown jam dan menit, misalnya `setScheduleTime(page, "Jam mulai", "07:30")`. */
export async function setScheduleTime(page: Page, label: "Jam mulai" | "Jam selesai", hhmm: string) {
  const [hour, minute] = hhmm.split(":");
  await field(page, `${label}, jam`).selectOption(hour);
  await field(page, `${label}, menit`).selectOption(minute);
}

/** Nilai jam di form jadwal sebagai "HH:MM". */
export async function scheduleTimeValue(page: Page, label: "Jam mulai" | "Jam selesai") {
  return `${await field(page, `${label}, jam`).inputValue()}:${await field(page, `${label}, menit`).inputValue()}`;
}

// ---------- Data uji Sprint 2 (absensi) ----------

import { zonedParts } from "../src/lib/time";
import { defaultYearDates } from "../src/lib/academic";
import { currentQrCode } from "../src/lib/server/attendance/qr-code";

/**
 * Alamat yang dibuka kamera HP saat memindai QR sesi ini sekarang. Isi QR berganti setiap 30 detik (I4-21), jadi
 * dibuat tepat sebelum dipakai, bukan disimpan di awal tes.
 */
export const absenUrl = (sessionId: number, qrToken: string) =>
  `/siswa/absen?t=${currentQrCode({ id: sessionId, qrToken }).code}`;

export const SCHOOL = { latitude: -6.17511, longitude: 106.865039 }; // lokasi seed, radius 100 m
export const E2E_CLASS = "XII E2E";
/** Siswa khusus tes absensi (username = NIS, password sama dengan akun seed). */
export const E2E_STUDENTS = ["9900001", "9900002", "9900003", "9900004", "9900005", "9900006", "9900007"];

const pad = (n: number) => String(n).padStart(2, "0");
export const toHhmm = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** Waktu lokal sekolah sekarang. Tes absensi dilewati di dekat tengah malam. */
export function jakartaNow() {
  return zonedParts(new Date(), "Asia/Jakarta");
}
export const tooCloseToMidnight = () => {
  const { minutes } = jakartaNow();
  return minutes < 20 || minutes > 22 * 60 + 50;
};

// ---------- Data master uji (iterasi 4) ----------
// Siswa, jadwal, dan sesi sekarang terhubung ke tahun ajaran, semester, dan kelas, jadi data uji
// dibuat lewat helper berikut. Semua aman dipanggil berulang kali.

/** Tanggal sekolah hari ini, "YYYY-MM-DD". */
export const today = () => jakartaNow().date;

export type Term = { semesterId: number; yearId: number; yearStart: string; yearEnd: string };

/**
 * Semester yang memuat tanggal `date` ("YYYY-MM-DD", default hari ini) beserta tahun ajarannya.
 * Seed hanya membuat tahun ajaran berjalan; tes dengan tanggal tetap yang dijalankan di tahun ajaran
 * lain mendapat tahun ajaran Juli–Juni baru lengkap dengan kedua semesternya.
 */
export async function termOn(date = today()): Promise<Term> {
  const find = () =>
    db<Term>(
      `SELECT s.id AS "semesterId", y.id AS "yearId",
              to_char(y.start_date, 'YYYY-MM-DD') AS "yearStart", to_char(y.end_date, 'YYYY-MM-DD') AS "yearEnd"
       FROM semesters s JOIN academic_years y ON y.id = s.academic_year_id
       WHERE s.start_date <= $1::date AND s.end_date >= $1::date`,
      [date],
    );
  const [found] = await find();
  if (found) return found;
  const [y, m] = date.split("-").map(Number);
  const d = defaultYearDates(m >= 7 ? y : y - 1);
  const [year] = await db<{ id: number }>(
    `INSERT INTO academic_years (name, start_date, end_date) VALUES ($1, $2::date, $3::date)
     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [d.name, d.startDate, d.endDate],
  );
  for (const s of d.semesters) {
    await db(
      `INSERT INTO semesters (academic_year_id, number, start_date, end_date) VALUES ($1, $2, $3::date, $4::date)
       ON CONFLICT (academic_year_id, number) DO NOTHING`,
      [year.id, s.number, s.startDate, s.endDate],
    );
  }
  const [created] = await find();
  return created;
}

/**
 * Kelas uji di tahun ajaran yang memuat `date` (default hari ini). Memakai jurusan pertama (RPL) dan
 * rombel 99 agar tidak tertukar dengan kelas seed. `homeroom` = username guru wali kelas.
 */
export async function ensureClass(
  name: string,
  {
    grade = 12,
    section = 99,
    date,
    homeroom,
  }: { grade?: number; section?: number; date?: string; homeroom?: string | null } = {},
) {
  const { yearId } = await termOn(date);
  const [row] = await db<{ id: number }>(
    `INSERT INTO classes (academic_year_id, grade, major_id, section, name)
     VALUES ($1, $2, (SELECT id FROM majors ORDER BY code LIMIT 1), $3, $4)
     ON CONFLICT (academic_year_id, name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [yearId, grade, section, name],
  );
  if (homeroom !== undefined) await setHomeroom(row.id, homeroom);
  return row.id;
}

/** Id kelas berdasarkan nama di tahun ajaran yang memuat `date` (default hari ini), misalnya kelas seed. */
export async function classId(name: string, date = today()) {
  const [row] = await db<{ id: number }>(
    `SELECT c.id FROM classes c JOIN academic_years y ON y.id = c.academic_year_id
     WHERE c.name = $1 AND y.start_date <= $2::date AND y.end_date >= $2::date`,
    [name, date],
  );
  if (!row) throw new Error(`Kelas ${name} tidak ada di tahun ajaran yang memuat ${date}`);
  return row.id;
}

/** Wali kelas sebuah kelas (username guru), atau `null` untuk mengosongkan. */
export async function setHomeroom(classId: number, username: string | null) {
  await db(
    `UPDATE classes SET homeroom_teacher_id = (SELECT t.id FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = $2::text)
     WHERE id = $1`,
    [classId, username],
  );
}

/** Mata pelajaran berdasarkan nama; dibuat jika belum ada. */
export async function ensureSubject(name: string) {
  const [row] = await db<{ id: number }>(
    `INSERT INTO subjects (name, name_key) VALUES ($1::text, lower($1::text))
     ON CONFLICT (name_key) DO UPDATE SET name_key = EXCLUDED.name_key RETURNING id`,
    [name],
  );
  return row.id;
}

/**
 * Siswa uji (username = NIS, password sama dengan akun seed). Siswa baru didaftarkan di kelas
 * `classId` sejak awal tahun ajaran kelas itu; siswa yang sudah punya riwayat kelas tetap di kelasnya
 * (riwayat kelas satu siswa tidak boleh tumpang tindih).
 */
export async function ensureStudent(nis: string, name: string, classId: number) {
  await db(
    `INSERT INTO users (username, password_hash, role)
     SELECT $1::text, password_hash, 'STUDENT' FROM users WHERE username = 'admin'
     ON CONFLICT (username) DO NOTHING`,
    [nis],
  );
  const [student] = await db<{ id: number }>(
    `INSERT INTO students (user_id, nis, name) SELECT id, $1::text, $2::text FROM users WHERE username = $1::text
     ON CONFLICT (nis) DO UPDATE SET nis = EXCLUDED.nis RETURNING id`,
    [nis, name],
  );
  await db(
    `INSERT INTO class_enrollments (student_id, class_id, joined_at)
     SELECT $1::int, c.id, y.start_date FROM classes c JOIN academic_years y ON y.id = c.academic_year_id
     WHERE c.id = $2::int AND NOT EXISTS (SELECT 1 FROM class_enrollments WHERE student_id = $1::int)`,
    [student.id, classId],
  );
  return student.id;
}

/** Jadwal pelajaran di semester yang memuat `date` (default hari ini). `day`: 1 = Senin ... 7 = Minggu. */
export async function insertSchedule(v: {
  classId: number;
  subject: string;
  day: number;
  start: string;
  end: string;
  teacher?: string;
  date?: string;
}) {
  const { semesterId } = await termOn(v.date);
  const subjectId = await ensureSubject(v.subject);
  const [row] = await db<{ id: number }>(
    `INSERT INTO schedules (semester_id, class_id, subject_id, teacher_id, day, start_time, end_time)
     SELECT $1::int, $2::int, $3::int, t.id, $4::int, $5::time, $6::time
     FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.username = $7::text
     RETURNING id`,
    [semesterId, v.classId, subjectId, v.day, v.start, v.end, v.teacher ?? "guru1"],
  );
  return row.id;
}

/**
 * Sesi absensi untuk sebuah jadwal, dibuka oleh guru jadwal itu. `openedAt`/`expiresAt` adalah
 * ekspresi SQL waktu UTC (kolom timestamp disimpan dalam UTC), misalnya `"now() - interval '5 minutes'"`
 * atau `"'2026-10-05 00:30:00'"`. Tanggal sesi dihitung dari `openedAt` menurut jam sekolah.
 */
export async function insertSession(
  scheduleId: number,
  {
    token,
    openedAt = "now()",
    expiresAt = "now() + interval '10 minutes'",
    status = "ACTIVE",
  }: { token: string; openedAt?: string; expiresAt?: string; status?: "ACTIVE" | "CLOSED" },
) {
  const [row] = await db<{ id: number }>(
    `INSERT INTO attendance_sessions (teacher_id, schedule_id, qr_token, session_date, opened_at, expires_at, status)
     SELECT teacher_id, id, $2::text, ((${openedAt})::timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')::date,
            ${openedAt}, ${expiresAt}, $3::"SessionStatus"
     FROM schedules WHERE id = $1
     RETURNING id`,
    [scheduleId, token, status],
  );
  return row.id;
}

/** Pengajuan izin/sakit atas nama siswanya sendiri (`created_by` = akun siswa). Tanggal "YYYY-MM-DD". */
export async function insertLeave(
  studentId: number,
  v: { type: "IZIN" | "SAKIT"; from: string; to?: string; reason: string; status: "PENDING" | "APPROVED" | "REJECTED" },
) {
  await db(
    `INSERT INTO leave_requests (student_id, type, date_from, date_to, reason, status, created_by)
     SELECT id, $2::"LeaveType", $3::date, $4::date, $5::text, $6::"LeaveStatus", user_id FROM students WHERE id = $1`,
    [studentId, v.type, v.from, v.to ?? v.from, v.reason, v.status],
  );
}

/** Siswa yang pernah terdaftar di kelas uji. */
const CLASS_STUDENTS = "SELECT student_id FROM class_enrollments WHERE class_id = $1";

/** Mengosongkan absensi, izin, jadwal, absen harian, acara kalender, dan wali kelas sebuah kelas uji, agar tes bisa diulang. */
export async function clearClassData(classId: number) {
  await db(`DELETE FROM attendance WHERE student_id IN (${CLASS_STUDENTS})`, [classId]);
  await db(`DELETE FROM leave_requests WHERE student_id IN (${CLASS_STUDENTS})`, [classId]);
  await db("DELETE FROM attendance_sessions WHERE schedule_id IN (SELECT id FROM schedules WHERE class_id = $1)", [classId]);
  await db("DELETE FROM attendance_sessions WHERE class_id = $1", [classId]); // absen harian (D-28)
  await db("DELETE FROM schedules WHERE class_id = $1", [classId]);
  await db("DELETE FROM school_events WHERE id IN (SELECT event_id FROM school_event_classes WHERE class_id = $1)", [classId]);
  await setHomeroom(classId, null);
}

/**
 * Menyiapkan kelas XII E2E: siswa uji dan jadwal guru1 yang sedang berlangsung
 * (mulai 10 menit lalu, selesai 60 menit lagi). Aman dipanggil berulang kali.
 */
export async function ensureLiveSchedule(
  className = E2E_CLASS,
  subject = "Uji Absensi",
  students: string[] = E2E_STUDENTS,
  namePrefix = "Siswa E2E",
) {
  const { weekday, minutes } = jakartaNow();
  const id = await ensureClass(className);
  for (const [i, nis] of students.entries()) await ensureStudent(nis, `${namePrefix} ${i + 1}`, id);
  const start = toHhmm(minutes - 10);
  const end = toHhmm(Math.min(minutes + 60, 23 * 60 + 59));
  const subjectId = await ensureSubject(subject);
  const [existing] = await db<{ id: number }>("SELECT id FROM schedules WHERE class_id = $1 AND subject_id = $2", [
    id,
    subjectId,
  ]);
  if (existing) {
    await db("UPDATE schedules SET day = $1, start_time = $2, end_time = $3, is_active = true WHERE id = $4", [
      weekday,
      start,
      end,
      existing.id,
    ]);
    return existing.id;
  }
  return insertSchedule({ classId: id, subject, day: weekday, start, end });
}

/** Token QR sesi terbaru untuk jadwal tertentu. */
export async function latestSessionToken(scheduleId: number) {
  const [row] = await db<{ id: number; qr_token: string }>(
    "SELECT id, qr_token FROM attendance_sessions WHERE schedule_id = $1 ORDER BY opened_at DESC LIMIT 1",
    [scheduleId],
  );
  return row;
}

/**
 * Menggeser jam pelajaran sebuah jadwal relatif terhadap sekarang (dalam menit),
 * misalnya (-60, 10) = mulai 60 menit lalu, selesai 10 menit lagi.
 * Dipakai untuk membuka/menutup jendela absen selesai tanpa menunggu.
 */
export async function setLessonWindow(scheduleId: number, startOffset: number, endOffset: number) {
  const { minutes } = jakartaNow();
  const clamp = (m: number) => Math.max(0, Math.min(23 * 60 + 59, m));
  await db("UPDATE schedules SET start_time = $1, end_time = $2 WHERE id = $3", [
    toHhmm(clamp(minutes + startOffset)),
    toHhmm(clamp(minutes + endOffset)),
    scheduleId,
  ]);
}
