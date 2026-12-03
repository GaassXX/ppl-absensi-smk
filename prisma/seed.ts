// Data seed untuk pengembangan. Jalankan: npx prisma db seed
// Password di bawah HANYA untuk development, jangan dipakai di production.
import "dotenv/config";
import argon2 from "argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role, type SubjectGroup } from "../src/generated/prisma/client";
import { classNameFor, defaultYearDates, subjectNameKey } from "../src/lib/academic";
import { zonedParts } from "../src/lib/time";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DEV_PASSWORD = "password123";
const TIMEZONE = process.env.APP_TIMEZONE || "Asia/Jakarta";

// Kolom `time` di Prisma memakai DateTime; hanya bagian jamnya yang disimpan.
const time = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);
// Kolom `date` di Prisma memakai DateTime tengah malam UTC.
const date = (yyyymmdd: string) => new Date(`${yyyymmdd}T00:00:00Z`);

async function upsertUser(username: string, role: Role, passwordHash: string) {
  return prisma.user.upsert({
    where: { username },
    update: {},
    create: { username, role, passwordHash },
  });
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
  const academicYear = await prisma.academicYear.upsert({
    where: { name: d.name },
    update: {},
    create: { name: d.name, startDate: date(d.startDate), endDate: date(d.endDate) },
  });
  const semesters = [];
  for (const s of d.semesters) {
    semesters.push(
      await prisma.semester.upsert({
        where: { academicYearId_number: { academicYearId: academicYear.id, number: s.number } },
        update: {},
        create: { academicYearId: academicYear.id, number: s.number, startDate: date(s.startDate), endDate: date(s.endDate) },
      }),
    );
  }
  const current = semesters.find((s) => s.startDate <= date(today) && s.endDate >= date(today)) ?? semesters[0];
  return { academicYear, currentSemester: current };
}

async function main() {
  const passwordHash = await argon2.hash(DEV_PASSWORD);

  // Admin/TU
  const adminUser = await upsertUser("admin", Role.ADMIN, passwordHash);
  await prisma.admin.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: { userId: adminUser.id, name: "Admin TU" },
  });

  // Tahun ajaran dan semester berjalan
  const { academicYear, currentSemester } = await seedAcademicYear();

  // Jurusan
  const majors = new Map<string, number>();
  for (const m of [
    { code: "RPL", name: "Rekayasa Perangkat Lunak" },
    { code: "TKJ", name: "Teknik Komputer dan Jaringan" },
  ]) {
    const major = await prisma.major.upsert({ where: { code: m.code }, update: {}, create: m });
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
    const row = await prisma.schoolClass.upsert({
      where: { academicYearId_name: { academicYearId: academicYear.id, name } },
      update: {},
      create: { academicYearId: academicYear.id, grade: c.grade, majorId: majors.get(c.major)!, section: c.section, name },
    });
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
    const row = await prisma.subject.upsert({ where: { nameKey }, update: {}, create: { ...s, nameKey } });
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
    const user = await upsertUser(t.username, Role.TEACHER, passwordHash);
    const teacher = await prisma.teacher.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, nip: t.nip, name: t.name },
    });
    const hasSchedules = await prisma.schedule.count({ where: { teacherId: teacher.id } });
    if (hasSchedules === 0) {
      await prisma.schedule.createMany({
        data: t.schedules.map((s) => ({
          semesterId: currentSemester.id,
          teacherId: teacher.id,
          classId: classes.get(s.className)!,
          subjectId: subjects.get(s.subject)!,
          day: s.day,
          startTime: time(s.start),
          endTime: time(s.end),
        })),
      });
    }
  }

  // Wali kelas (MD-03): guru1 untuk XI RPL 1, guru2 untuk XI RPL 2
  for (const [className, username] of [
    ["XI RPL 1", "guru1"],
    ["XI RPL 2", "guru2"],
  ]) {
    const teacher = await prisma.teacher.findFirstOrThrow({ where: { user: { username } }, select: { id: true } });
    await prisma.schoolClass.updateMany({
      where: { id: classes.get(className)!, homeroomTeacherId: null },
      data: { homeroomTeacherId: teacher.id },
    });
  }

  // Guru BK (MD-08)
  const bkUser = await upsertUser("bk1", Role.COUNSELOR, passwordHash);
  await prisma.counselor.upsert({
    where: { userId: bkUser.id },
    update: {},
    create: { userId: bkUser.id, nip: "198803032012032003", name: "Rina Marlina" },
  });

  // Orang tua
  const parentIds: number[] = [];
  for (const p of [
    { username: "ortu1", name: "Ahmad Wijaya" },
    { username: "ortu2", name: "Dewi Lestari" },
  ]) {
    const user = await upsertUser(p.username, Role.PARENT, passwordHash);
    const parent = await prisma.parent.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, name: p.name },
    });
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
    const user = await upsertUser(s.nis, Role.STUDENT, passwordHash);
    const student = await prisma.student.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        nis: s.nis,
        nisn: s.nisn,
        name: s.name,
        gender: s.gender,
        entryYear: 2025,
        parentId: s.parent === null ? null : parentIds[s.parent],
      },
    });
    if ((await prisma.classEnrollment.count({ where: { studentId: student.id } })) === 0) {
      await prisma.classEnrollment.create({
        data: { studentId: student.id, classId: classes.get(s.className)!, joinedAt: academicYear.startDate },
      });
    }
  }

  // Lokasi sekolah (koordinat contoh, sesuaikan dengan lokasi asli sekolah)
  if ((await prisma.schoolLocation.count()) === 0) {
    await prisma.schoolLocation.create({
      data: {
        name: "SMK Putra Perdana Indonesia",
        latitude: "-6.1751100",
        longitude: "106.8650390",
        radiusM: 100,
      },
    });
  }

  console.log(`Seed selesai. Semua akun memakai password: ${DEV_PASSWORD}`);
  console.log(`Tahun ajaran ${academicYear.name}, jadwal contoh di semester ${currentSemester.number === 1 ? "Ganjil" : "Genap"}.`);
  console.log("Akun: admin, guru1, guru2 (wali kelas), bk1 (Guru BK), ortu1, ortu2, siswa 2024001-2024006 (username = NIS)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
