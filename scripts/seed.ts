// `npm run db:seed` (MG-17): data contoh untuk development dan tes E2E, pengganti prisma/seed.ts.
// Isi dan urutannya sama dengan versi Prisma, jadi di database baru id setiap baris juga sama.
// Bisa dijalankan ulang: data yang sudah ada tidak diubah, sama dengan `upsert` berisi `update: {}` di Prisma.
// Password di bawah HANYA untuk development, jangan dipakai di production.
import argon2 from "argon2";
import { and, eq, isNull } from "drizzle-orm";
import { classNameFor, defaultYearDates, subjectNameKey } from "#lib/academic.js";
import type { Role, SubjectGroup } from "#lib/enums.js";
import { db } from "#lib/server/db.js";
import * as schema from "#lib/server/schema.js";
import { zonedParts } from "#lib/time.js";

const DEV_PASSWORD = "password123";
const TIMEZONE = process.env.APP_TIMEZONE || "Asia/Jakarta";

// Kolom jam: Date tanggal 1 Januari 1970, hanya bagian jamnya yang disimpan.
const time = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);
// Kolom tanggal: Date tengah malam UTC.
const date = (yyyymmdd: string) => new Date(`${yyyymmdd}T00:00:00Z`);

/**
 * Pengganti `upsert` Prisma berisi `update: {}`: cari dulu, tambahkan jika belum ada. Sengaja tidak memakai
 * `onConflictDoNothing`: `INSERT ... ON CONFLICT` tetap mengambil nomor id berikutnya walaupun barisnya tidak
 * jadi ditambah, jadi setiap kali seed diulang, id data baru melompat. Prisma di sini juga mencari dulu.
 */
async function findOrCreate<T>(find: () => Promise<T | undefined>, create: () => Promise<T[]>): Promise<T> {
  return (await find()) ?? (await create())[0];
}

function upsertUser(username: string, role: Role, passwordHash: string) {
  return findOrCreate(
    () => db.query.users.findFirst({ where: { username } }),
    () => db.insert(schema.users).values({ username, role, passwordHash }).returning(),
  );
}

/**
 * Tahun ajaran yang memuat hari ini. Semester dibuat menutup setahun penuh (Juli-Desember dan
 * Januari-Juni) supaya tes dan uji manual bisa dijalankan kapan saja. Tanggal sebenarnya
 * disesuaikan Admin TU di menu Tahun Ajaran mengikuti kalender pendidikan provinsi.
 */
async function seedAcademicYear() {
  const today = zonedParts(new Date(), TIMEZONE).date;
  const [year, month] = today.split("-").map(Number);
  const startYear = month >= 7 ? year : year - 1;
  const d = defaultYearDates(startYear);
  const academicYear = await findOrCreate(
    () => db.query.academicYears.findFirst({ where: { name: d.name } }),
    () =>
      db
        .insert(schema.academicYears)
        .values({ name: d.name, startDate: date(d.startDate), endDate: date(d.endDate) })
        .returning(),
  );
  const semesters = [];
  for (const s of d.semesters) {
    semesters.push(
      await findOrCreate(
        () => db.query.semesters.findFirst({ where: { academicYearId: academicYear.id, number: s.number } }),
        () =>
          db
            .insert(schema.semesters)
            .values({ academicYearId: academicYear.id, number: s.number, startDate: date(s.startDate), endDate: date(s.endDate) })
            .returning(),
      ),
    );
  }
  const current = semesters.find((s) => s.startDate <= date(today) && s.endDate >= date(today)) ?? semesters[0];
  return { academicYear, currentSemester: current };
}

async function main() {
  const passwordHash = await argon2.hash(DEV_PASSWORD);

  // Admin/TU
  const adminUser = await upsertUser("admin", "ADMIN", passwordHash);
  await findOrCreate(
    () => db.query.admins.findFirst({ where: { userId: adminUser.id } }),
    () => db.insert(schema.admins).values({ userId: adminUser.id, name: "Admin TU" }).returning(),
  );

  // Tahun ajaran dan semester berjalan
  const { academicYear, currentSemester } = await seedAcademicYear();

  // Jurusan
  const majors = new Map<string, number>();
  for (const m of [
    { code: "RPL", name: "Rekayasa Perangkat Lunak" },
    { code: "TKJ", name: "Teknik Komputer dan Jaringan" },
  ]) {
    const major = await findOrCreate(
      () => db.query.majors.findFirst({ where: { code: m.code } }),
      () => db.insert(schema.majors).values(m).returning(),
    );
    majors.set(m.code, major.id);
  }

  // Kelas tahun ajaran berjalan
  const classes = new Map<string, number>();
  for (const c of [
    { grade: 10, major: "RPL", section: 1 },
    { grade: 10, major: "TKJ", section: 1 },
    { grade: 11, major: "RPL", section: 1 },
    { grade: 11, major: "RPL", section: 2 },
    { grade: 11, major: "TKJ", section: 1 },
    { grade: 12, major: "RPL", section: 1 },
    { grade: 12, major: "TKJ", section: 1 },
  ]) {
    const name = classNameFor(c.grade, c.major, c.section);
    const row = await findOrCreate(
      () => db.query.classes.findFirst({ where: { academicYearId: academicYear.id, name } }),
      () =>
        db
          .insert(schema.classes)
          .values({ academicYearId: academicYear.id, grade: c.grade, majorId: majors.get(c.major)!, section: c.section, name })
          .returning(),
    );
    classes.set(name, row.id);
  }

  // Mata pelajaran
  const subjects = new Map<string, number>();
  const subjectList: { name: string; code: string; group: SubjectGroup }[] = [
    { name: "Pendidikan Pancasila", code: "PP", group: "UMUM" },
    { name: "Bahasa Indonesia", code: "BIND", group: "UMUM" },
    { name: "Matematika", code: "MTK", group: "UMUM" },
    { name: "Bahasa Inggris", code: "BING", group: "UMUM" },
    { name: "Pemrograman Web", code: "PWEB", group: "KEJURUAN" },
    { name: "Basis Data", code: "BD", group: "KEJURUAN" },
    { name: "Administrasi Sistem Jaringan", code: "ASJ", group: "KEJURUAN" },
  ];
  for (const s of subjectList) {
    const nameKey = subjectNameKey(s.name);
    const row = await findOrCreate(
      () => db.query.subjects.findFirst({ where: { nameKey } }),
      () =>
        db
          .insert(schema.subjects)
          .values({ ...s, nameKey })
          .returning(),
    );
    subjects.set(s.name, row.id);
  }

  // Guru dan jadwal semester berjalan
  const teachers = [
    {
      username: "guru1",
      nip: "198501012010011001",
      name: "Budi Santoso",
      schedules: [
        { className: "XI RPL 1", subject: "Pemrograman Web", day: 1, start: "07:00", end: "08:30" },
        { className: "XI RPL 2", subject: "Pemrograman Web", day: 2, start: "09:00", end: "10:30" },
      ],
    },
    {
      username: "guru2",
      nip: "199002022015022002",
      name: "Siti Rahmawati",
      schedules: [{ className: "XI RPL 1", subject: "Basis Data", day: 3, start: "07:00", end: "08:30" }],
    },
  ];

  for (const t of teachers) {
    const user = await upsertUser(t.username, "TEACHER", passwordHash);
    const teacher = await findOrCreate(
      () => db.query.teachers.findFirst({ where: { userId: user.id } }),
      () => db.insert(schema.teachers).values({ userId: user.id, nip: t.nip, name: t.name }).returning(),
    );
    const hasSchedules = await db.$count(schema.schedules, eq(schema.schedules.teacherId, teacher.id));
    if (hasSchedules === 0) {
      await db.insert(schema.schedules).values(
        t.schedules.map((s) => ({
          semesterId: currentSemester.id,
          teacherId: teacher.id,
          classId: classes.get(s.className)!,
          subjectId: subjects.get(s.subject)!,
          day: s.day,
          startTime: time(s.start),
          endTime: time(s.end),
        })),
      );
    }
  }

  // Wali kelas (MD-03): guru1 untuk XI RPL 1, guru2 untuk XI RPL 2
  for (const [className, username] of [
    ["XI RPL 1", "guru1"],
    ["XI RPL 2", "guru2"],
  ]) {
    const teacher = await db.query.teachers.findFirst({ where: { user: { username } }, columns: { id: true } });
    if (!teacher) throw new Error(`Guru dengan username ${username} tidak ditemukan.`);
    await db
      .update(schema.classes)
      .set({ homeroomTeacherId: teacher.id })
      .where(and(eq(schema.classes.id, classes.get(className)!), isNull(schema.classes.homeroomTeacherId)));
  }

  // Guru BK (MD-08)
  const bkUser = await upsertUser("bk1", "COUNSELOR", passwordHash);
  await findOrCreate(
    () => db.query.counselors.findFirst({ where: { userId: bkUser.id } }),
    () => db.insert(schema.counselors).values({ userId: bkUser.id, nip: "198803032012032003", name: "Rina Marlina" }).returning(),
  );

  // Orang tua
  const parentIds: number[] = [];
  for (const p of [
    { username: "ortu1", name: "Ahmad Wijaya" },
    { username: "ortu2", name: "Dewi Lestari" },
  ]) {
    const user = await upsertUser(p.username, "PARENT", passwordHash);
    const parent = await findOrCreate(
      () => db.query.parents.findFirst({ where: { userId: user.id } }),
      () => db.insert(schema.parents).values({ userId: user.id, name: p.name }).returning(),
    );
    parentIds.push(parent.id);
  }

  // Siswa (beberapa terhubung ke orang tua), terdaftar di kelasnya sejak awal tahun ajaran
  const students = [
    { nis: "2024001", nisn: "0081234561", name: "Rizky Wijaya", gender: "L", className: "XI RPL 1", parent: 0 },
    { nis: "2024002", nisn: "0081234562", name: "Nadia Wijaya", gender: "P", className: "XI RPL 2", parent: 0 },
    { nis: "2024003", nisn: "0081234563", name: "Fajar Lestari", gender: "L", className: "XI RPL 1", parent: 1 },
    { nis: "2024004", nisn: null, name: "Putri Ayu", gender: "P", className: "XI RPL 1", parent: null },
    { nis: "2024005", nisn: null, name: "Dimas Pratama", gender: "L", className: "XI RPL 2", parent: null },
    { nis: "2024006", nisn: null, name: "Salsa Amelia", gender: "P", className: "XI RPL 2", parent: null },
  ] as const;
  for (const s of students) {
    const user = await upsertUser(s.nis, "STUDENT", passwordHash);
    const student = await findOrCreate(
      () => db.query.students.findFirst({ where: { userId: user.id } }),
      () =>
        db
          .insert(schema.students)
          .values({
            userId: user.id,
            nis: s.nis,
            nisn: s.nisn,
            name: s.name,
            gender: s.gender,
            entryYear: 2025,
            parentId: s.parent === null ? null : parentIds[s.parent],
          })
          .returning(),
    );
    if ((await db.$count(schema.classEnrollments, eq(schema.classEnrollments.studentId, student.id))) === 0) {
      await db
        .insert(schema.classEnrollments)
        .values({ studentId: student.id, classId: classes.get(s.className)!, joinedAt: academicYear.startDate });
    }
  }

  // Lokasi sekolah (koordinat contoh, sesuaikan dengan lokasi asli sekolah)
  if ((await db.$count(schema.schoolLocations)) === 0) {
    await db.insert(schema.schoolLocations).values({
      name: "SMK Putra Perdana Indonesia",
      latitude: -6.17511,
      longitude: 106.865039,
      radiusM: 100,
    });
  }

  console.log(`Seed selesai. Semua akun memakai password: ${DEV_PASSWORD}`);
  console.log(
    `Tahun ajaran ${academicYear.name}, jadwal contoh di semester ${currentSemester.number === 1 ? "Ganjil" : "Genap"}.`,
  );
  console.log("Akun: admin, guru1, guru2 (wali kelas), bk1 (Guru BK), ortu1, ortu2, siswa 2024001-2024006 (username = NIS)");
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}
