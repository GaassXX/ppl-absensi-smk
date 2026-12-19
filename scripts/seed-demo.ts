// `bun run db:seed:demo`: data contoh tambahan dalam jumlah besar untuk demo dan uji manual, di atas `bun run db:seed`.
// Menambah guru, kelas, siswa, orang tua, jadwal seminggu penuh, riwayat absen (pelajaran dan harian) beberapa minggu
// terakhir, izin/sakit/dispensasi, dan catatan BK. Hari ini sengaja dibiarkan kosong supaya alur absen bisa dicoba langsung.
//
// Tidak dipakai tes E2E: seed dasar tetap kecil supaya hasil tes tidak bergantung pada data ini.
// Hanya dijalankan sekali. Untuk mengulang dari awal: `bun run db:reset`, lalu `bun run db:seed:demo`.
// Password di bawah HANYA untuk development, jangan dipakai di production.
import { randomBytes } from "node:crypto";
import argon2 from "argon2";
import { eq } from "drizzle-orm";
import { classNameFor, isoDate, shiftDate, subjectNameKey } from "#lib/academic.js";
import type { SubjectGroup } from "#lib/enums.js";
import { db } from "#lib/server/db.js";
import * as schema from "#lib/server/schema.js";
import { hhmmToMinutes, zonedParts, zonedToUtc } from "#lib/time.js";

const DEV_PASSWORD = "password123";
const TIMEZONE = process.env.APP_TIMEZONE || "Asia/Jakarta";
const LATE_AFTER_MINUTES = Number(process.env.LATE_AFTER_MINUTES || 5);
/** Banyak minggu riwayat absen sebelum hari ini. */
const HISTORY_WEEKS = 4;
/** Target jumlah siswa per kelas. */
const STUDENTS_PER_CLASS = 24;
/** Sama dengan bawaan Pengaturan (DEFAULT_DAILY). */
const DAILY = { start: "07:00", end: "15:30", checkoutMinutes: 15 };

const time = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`);
const date = (yyyymmdd: string) => new Date(`${yyyymmdd}T00:00:00Z`);
const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const minutesOf = (t: Date) => t.getUTCHours() * 60 + t.getUTCMinutes();

// Acak dengan benih tetap (mulberry32): hasil seed sama setiap kali dijalankan di database baru.
let seed = 20261214;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const chance = (p: number) => rand() < p;
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)];
/** Waktu UTC dari tanggal dan menit lokal sekolah. */
const at = (day: string, minutes: number, seconds = between(0, 59)) =>
  new Date(zonedToUtc(day, hhmm(minutes), TIMEZONE).getTime() + seconds * 1000);

const MALE = [
  "Andi",
  "Bagus",
  "Rafi",
  "Yoga",
  "Fikri",
  "Arif",
  "Hendra",
  "Ilham",
  "Galih",
  "Reza",
  "Aditya",
  "Bayu",
  "Dafa",
  "Eko",
  "Farhan",
  "Gilang",
  "Hafiz",
  "Irfan",
  "Joko",
  "Kevin",
  "Lutfi",
  "Naufal",
  "Oki",
  "Rendi",
  "Satria",
  "Teguh",
  "Wahyu",
  "Zaki",
];
const FEMALE = [
  "Ayu",
  "Bunga",
  "Citra",
  "Dinda",
  "Elsa",
  "Fitri",
  "Gita",
  "Hana",
  "Indah",
  "Jihan",
  "Kirana",
  "Laras",
  "Maya",
  "Nabila",
  "Olivia",
  "Putri",
  "Rara",
  "Sinta",
  "Tiara",
  "Utami",
  "Vina",
  "Wulan",
  "Yuni",
  "Zahra",
  "Anisa",
  "Dewi",
  "Intan",
  "Nurul",
];
const FAMILY = [
  "Saputra",
  "Hidayat",
  "Kurniawan",
  "Pratama",
  "Setiawan",
  "Nugroho",
  "Wibowo",
  "Permana",
  "Ramadhan",
  "Firmansyah",
  "Gunawan",
  "Hakim",
  "Irawan",
  "Kusuma",
  "Maulana",
  "Prasetyo",
  "Rahman",
  "Santoso",
  "Sutanto",
  "Utomo",
  "Wijayanto",
  "Yulianto",
  "Anggraini",
  "Lestari",
  "Rahayu",
  "Safitri",
  "Wulandari",
  "Puspita",
];

const NEW_SUBJECTS: { name: string; code: string; group: SubjectGroup }[] = [
  { name: "Pendidikan Agama Islam", code: "PAI", group: "UMUM" },
  { name: "Sejarah", code: "SEJ", group: "UMUM" },
  { name: "Pendidikan Jasmani", code: "PJOK", group: "UMUM" },
  { name: "Informatika", code: "INF", group: "UMUM" },
  { name: "Pemrograman Berorientasi Objek", code: "PBO", group: "KEJURUAN" },
  { name: "Pemrograman Perangkat Bergerak", code: "PPB", group: "KEJURUAN" },
  { name: "Komputer dan Jaringan Dasar", code: "KJD", group: "KEJURUAN" },
  { name: "Teknologi Layanan Jaringan", code: "TLJ", group: "KEJURUAN" },
];

const GENERAL = [
  "Pendidikan Pancasila",
  "Bahasa Indonesia",
  "Matematika",
  "Bahasa Inggris",
  "Pendidikan Agama Islam",
  "Sejarah",
  "Pendidikan Jasmani",
  "Informatika",
];
const VOCATIONAL: Record<string, string[]> = {
  RPL: ["Pemrograman Web", "Basis Data", "Pemrograman Berorientasi Objek", "Pemrograman Perangkat Bergerak"],
  TKJ: ["Administrasi Sistem Jaringan", "Komputer dan Jaringan Dasar", "Teknologi Layanan Jaringan"],
};

/** Guru baru (guru3 dan seterusnya) beserta mata pelajaran yang diajarnya. */
const NEW_TEACHERS: { name: string; gender: "L" | "P"; subjects: string[] }[] = [
  { name: "Agus Salim", gender: "L", subjects: ["Matematika"] },
  { name: "Sri Wahyuni", gender: "P", subjects: ["Bahasa Indonesia", "Sejarah"] },
  { name: "Hendra Gunawan", gender: "L", subjects: ["Pemrograman Web", "Pemrograman Berorientasi Objek"] },
  { name: "Lina Marlina", gender: "P", subjects: ["Bahasa Inggris"] },
  { name: "Yusuf Hamdani", gender: "L", subjects: ["Pendidikan Agama Islam", "Pendidikan Pancasila"] },
  { name: "Ratna Sari", gender: "P", subjects: ["Basis Data", "Pemrograman Perangkat Bergerak"] },
  { name: "Doni Firmansyah", gender: "L", subjects: ["Administrasi Sistem Jaringan", "Teknologi Layanan Jaringan"] },
  { name: "Wati Susilawati", gender: "P", subjects: ["Informatika", "Komputer dan Jaringan Dasar"] },
  { name: "Bambang Hermawan", gender: "L", subjects: ["Pendidikan Jasmani"] },
  { name: "Eka Puspitasari", gender: "P", subjects: ["Matematika", "Informatika"] },
  { name: "Rudi Hartono", gender: "L", subjects: ["Komputer dan Jaringan Dasar", "Administrasi Sistem Jaringan"] },
  { name: "Nur Aini", gender: "P", subjects: ["Bahasa Indonesia", "Bahasa Inggris", "Pendidikan Pancasila"] },
];

/** Jam pelajaran dalam sehari (waktu lokal sekolah). */
const SLOTS = [
  ["07:15", "08:45"],
  ["08:45", "10:15"],
  ["10:30", "12:00"],
  ["12:45", "14:15"],
  ["14:15", "15:30"],
] as const;
const LESSONS_PER_DAY = 3;

const SICK_REASONS = [
  "Demam dan batuk, sudah periksa ke puskesmas.",
  "Sakit perut sejak semalam.",
  "Flu berat, disarankan istirahat oleh dokter.",
  "Sakit gigi, kontrol ke dokter gigi.",
  "Pusing dan mual.",
];
const LEAVE_REASONS = [
  "Acara pernikahan kakak di luar kota.",
  "Mengurus pembuatan KTP di kecamatan.",
  "Menemani orang tua berobat ke rumah sakit.",
  "Ada keperluan keluarga yang mendesak.",
  "Takziah, nenek meninggal dunia.",
];
const MANUAL_REASONS = [
  "HP siswa rusak, dicatat manual oleh guru.",
  "GPS tidak terbaca di HP siswa.",
  "Baterai HP habis.",
  "Kamera HP tidak bisa membaca QR.",
];
const BK_NOTES = [
  "Siswa dipanggil karena sering terlambat. Alasannya jarak rumah jauh dan berangkat naik angkot. Disepakati berangkat lebih pagi.",
  "Beberapa kali tidak hadir tanpa keterangan. Sudah menghubungi orang tua lewat telepon, orang tua akan memantau.",
  "Konseling individu terkait motivasi belajar. Siswa mengaku kesulitan di mata pelajaran kejuruan.",
];

/** Kebiasaan siswa: menentukan peluang terlambat dan alpa. */
type Profile = "rajin" | "biasa" | "perhatian";
const LATE_CHANCE: Record<Profile, number> = { rajin: 0.03, biasa: 0.12, perhatian: 0.3 };
const ABSENT_CHANCE: Record<Profile, number> = { rajin: 0.01, biasa: 0.04, perhatian: 0.2 };

async function main() {
  if (await db.query.users.findFirst({ where: { username: "guru3" } })) {
    console.log(
      "Data demo sudah ada (akun guru3 ditemukan). Untuk mengulang dari awal: npm run db:reset, lalu npm run db:seed:demo.",
    );
    return;
  }
  const admin = await db.query.users.findFirst({ where: { username: "admin" } });
  const counselor = await db.query.counselors.findFirst({ where: { user: { username: "bk1" } } });
  const today = zonedParts(new Date(), TIMEZONE).date;
  const semester = await db.query.semesters.findFirst({
    where: { startDate: { lte: date(today) }, endDate: { gte: date(today) } },
    with: { academicYear: true },
  });
  if (!admin || !counselor || !semester) throw new Error("Data dasar belum ada. Jalankan npm run db:seed dulu.");
  const year = semester.academicYear;
  const startYear = Number(year.name.slice(0, 4));
  const passwordHash = await argon2.hash(DEV_PASSWORD);
  const location = await db.query.schoolLocations.findFirst({ where: { isActive: true } });
  const school = { lat: location?.latitude ?? -6.17511, lng: location?.longitude ?? 106.865039 };

  const summary = await db.transaction(async (tx) => {
    // ---------- Mata pelajaran ----------
    const subjectIds = new Map((await tx.query.subjects.findMany()).map((s) => [s.name, s.id]));
    const missingSubjects = NEW_SUBJECTS.filter((s) => !subjectIds.has(s.name));
    if (missingSubjects.length) {
      const rows = await tx
        .insert(schema.subjects)
        .values(missingSubjects.map((s) => ({ ...s, nameKey: subjectNameKey(s.name) })))
        .returning();
      for (const r of rows) subjectIds.set(r.name, r.id);
    }

    // ---------- Guru ----------
    const teacherSubjects = new Map<number, string[]>();
    const teacherUserId = new Map<number, number>();
    for (const [username, subjects] of [
      ["guru1", ["Pemrograman Web"]],
      ["guru2", ["Basis Data"]],
    ] as const) {
      const t = await tx.query.teachers.findFirst({ where: { user: { username } } });
      if (!t) continue;
      teacherSubjects.set(t.id, [...subjects]);
      teacherUserId.set(t.id, t.userId);
    }
    const newTeacherIds: number[] = [];
    for (const [i, t] of NEW_TEACHERS.entries()) {
      const [user] = await tx
        .insert(schema.users)
        .values({ username: `guru${i + 3}`, role: "TEACHER", passwordHash })
        .returning();
      // NIP 18 digit: tanggal lahir, tahun-bulan pengangkatan, jenis kelamin, nomor urut.
      const no = String(i + 3).padStart(3, "0");
      const nip = `19${80 + i}0${(i % 9) + 1}01201${String(i % 10)}0${(i % 9) + 1}${t.gender === "L" ? 1 : 2}${no}`;
      const [teacher] = await tx.insert(schema.teachers).values({ userId: user.id, nip, name: t.name }).returning();
      teacherSubjects.set(teacher.id, t.subjects);
      teacherUserId.set(teacher.id, user.id);
      newTeacherIds.push(teacher.id);
    }

    // ---------- Kelas ----------
    const majors = await tx.query.majors.findMany();
    const majorCode = new Map(majors.map((m) => [m.id, m.code]));
    const majorId = new Map(majors.map((m) => [m.code, m.id]));
    const existingClasses = await tx.query.classes.findMany({ where: { academicYearId: year.id } });
    const missingClasses = [
      { grade: 10, major: "RPL", section: 2 },
      { grade: 10, major: "TKJ", section: 2 },
      { grade: 12, major: "TKJ", section: 2 },
    ]
      .map((c) => ({ ...c, name: classNameFor(c.grade, c.major, c.section) }))
      .filter((c) => !existingClasses.some((e) => e.name === c.name) && majorId.has(c.major));
    if (missingClasses.length) {
      await tx.insert(schema.classes).values(
        missingClasses.map((c) => ({
          academicYearId: year.id,
          grade: c.grade,
          majorId: majorId.get(c.major)!,
          section: c.section,
          name: c.name,
        })),
      );
    }
    const classes = await tx.query.classes.findMany({ where: { academicYearId: year.id }, orderBy: { name: "asc" } });

    // Wali kelas untuk kelas yang belum punya, dari guru baru (satu guru satu kelas).
    const freeHomeroom = [...newTeacherIds];
    for (const c of classes.filter((c) => !c.homeroomTeacherId)) {
      const teacherId = freeHomeroom.shift();
      if (!teacherId) break;
      c.homeroomTeacherId = teacherId;
      await tx.update(schema.classes).set({ homeroomTeacherId: teacherId }).where(eq(schema.classes.id, c.id));
    }

    // ---------- Siswa dan orang tua ----------
    const enrollments = await tx.query.classEnrollments.findMany({ where: { leftAt: { isNull: true } } });
    const existingStudents = await tx.query.students.findMany({ columns: { nis: true, nisn: true } });
    const usedNis = new Set(existingStudents.map((s) => s.nis));
    const usedNisn = new Set(existingStudents.flatMap((s) => (s.nisn ? [s.nisn] : [])));
    let parentNo = 3;
    let newStudents = 0;
    let newParents = 0;
    const seqByYear = new Map<number, number>();
    for (const c of classes) {
      const have = enrollments.filter((e) => e.classId === c.id).length;
      const entryYear = startYear - (c.grade - 10);
      for (let n = have; n < STUDENTS_PER_CLASS; n++) {
        const gender = chance(0.5) ? "L" : "P";
        const family = pick(FAMILY);
        const name = `${pick(gender === "L" ? MALE : FEMALE)} ${family}`;
        // NIS = angkatan + nomor urut 4 digit, misalnya 20260001.
        let seq = seqByYear.get(entryYear) ?? 1;
        while (usedNis.has(`${entryYear}${String(seq).padStart(4, "0")}`)) seq++;
        const nis = `${entryYear}${String(seq).padStart(4, "0")}`;
        seqByYear.set(entryYear, seq + 1);
        usedNis.add(nis);
        let nisn: string | null = null;
        if (chance(0.85)) {
          do nisn = `00${String(entryYear - 2010).padStart(2, "0")}${String(between(0, 999999)).padStart(6, "0")}`;
          while (usedNisn.has(nisn));
          usedNisn.add(nisn);
        }

        let parentId: number | null = null;
        if (chance(0.4)) {
          const [pu] = await tx
            .insert(schema.users)
            .values({ username: `ortu${parentNo++}`, role: "PARENT", passwordHash })
            .returning();
          const parentName = `${pick(chance(0.5) ? MALE : FEMALE)} ${family}`;
          const [parent] = await tx.insert(schema.parents).values({ userId: pu.id, name: parentName }).returning();
          parentId = parent.id;
          newParents++;
        }

        const [su] = await tx.insert(schema.users).values({ username: nis, role: "STUDENT", passwordHash }).returning();
        const [student] = await tx
          .insert(schema.students)
          .values({ userId: su.id, nis, nisn, name, gender, entryYear, parentId })
          .returning();
        await tx.insert(schema.classEnrollments).values({ studentId: student.id, classId: c.id, joinedAt: year.startDate });
        newStudents++;
      }
    }

    // ---------- Jadwal: tiga pelajaran per hari, tanpa bentrok kelas maupun guru ----------
    type Busy = { day: number; start: number; end: number };
    const busy = new Map<string, Busy[]>();
    const occupy = (key: string, b: Busy) => busy.set(key, [...(busy.get(key) ?? []), b]);
    const isFree = (key: string, b: Busy) =>
      !(busy.get(key) ?? []).some((x) => x.day === b.day && x.start < b.end && b.start < x.end);
    for (const s of await tx.query.schedules.findMany({ where: { semesterId: semester.id } })) {
      const b = { day: s.day, start: minutesOf(s.startTime), end: minutesOf(s.endTime) };
      occupy(`c${s.classId}`, b);
      occupy(`t${s.teacherId}`, b);
    }
    const newSchedules: (typeof schema.schedules.$inferInsert)[] = [];
    for (const c of classes) {
      const subjects = [...GENERAL, ...(VOCATIONAL[majorCode.get(c.majorId) ?? ""] ?? [])];
      let turn = between(0, subjects.length - 1);
      for (let day = 1; day <= 5; day++) {
        let placed = (busy.get(`c${c.id}`) ?? []).filter((b) => b.day === day).length;
        for (const [start, end] of SLOTS) {
          if (placed >= LESSONS_PER_DAY) break;
          const slot = { day, start: hhmmToMinutes(start), end: hhmmToMinutes(end) };
          if (!isFree(`c${c.id}`, slot)) continue;
          // Mata pelajaran berikutnya yang punya guru kosong di jam ini.
          for (let tries = 0; tries < subjects.length; tries++) {
            const subject = subjects[turn++ % subjects.length];
            const free = [...teacherSubjects].filter(([id, list]) => list.includes(subject) && isFree(`t${id}`, slot));
            if (!free.length || !subjectIds.has(subject)) continue;
            const [teacherId] = pick(free);
            newSchedules.push({
              semesterId: semester.id,
              teacherId,
              classId: c.id,
              subjectId: subjectIds.get(subject)!,
              day,
              startTime: time(start),
              endTime: time(end),
            });
            occupy(`c${c.id}`, slot);
            occupy(`t${teacherId}`, slot);
            placed++;
            break;
          }
        }
      }
    }
    if (newSchedules.length) await tx.insert(schema.schedules).values(newSchedules);
    const schedules = await tx.query.schedules.findMany({ where: { semesterId: semester.id, isActive: true } });

    // ---------- Riwayat ----------
    const roster = await tx.query.classEnrollments.findMany({
      where: { leftAt: { isNull: true }, classId: { in: classes.map((c) => c.id) } },
      with: { student: { columns: { id: true, userId: true } } },
    });
    const studentsByClass = new Map<number, { id: number; userId: number }[]>();
    for (const r of roster) studentsByClass.set(r.classId, [...(studentsByClass.get(r.classId) ?? []), r.student]);
    const profile = new Map<number, Profile>();
    for (const r of roster) profile.set(r.student.id, chance(0.1) ? "perhatian" : chance(0.3) ? "biasa" : "rajin");

    // Hari sekolah (Senin-Jumat) beberapa minggu terakhir di dalam semester, tanpa hari ini.
    const semStart = isoDate(semester.startDate);
    const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() || 7;
    const days: string[] = [];
    for (let d = shiftDate(today, -7 * HISTORY_WEEKS); d < today; d = shiftDate(d, 1)) {
      if (weekday(d) <= 5 && d >= semStart) days.push(d);
    }

    // Izin dan sakit. Tanggal yang tertutup izin yang menunggu atau disetujui tidak diberi absen.
    const leaveRows: (typeof schema.leaveRequests.$inferInsert)[] = [];
    const excused = new Set<string>(); // `${studentId}|${tanggal}`
    const homeroomUserOf = (classId: number) => {
      const teacherId = classes.find((x) => x.id === classId)?.homeroomTeacherId;
      return (teacherId && teacherUserId.get(teacherId)) || admin.id;
    };
    const lastDays = days.slice(-3);
    for (const r of roster) {
      const count = profile.get(r.student.id) === "perhatian" ? between(0, 2) : chance(0.35) ? 1 : 0;
      const taken = new Set<string>();
      for (let k = 0; k < count && days.length > 3; k++) {
        const sick = chance(0.55);
        const length = sick ? between(1, 3) : 1;
        const startIdx = between(0, days.length - length);
        const span = days.slice(startIdx, startIdx + length);
        if (span.some((d) => taken.has(d))) continue;
        // Izin beberapa hari terakhir sebagian masih menunggu konfirmasi wali kelas.
        const status = span.some((d) => lastDays.includes(d)) && chance(0.6) ? "PENDING" : chance(0.12) ? "REJECTED" : "APPROVED";
        const createdAt = at(shiftDate(span[0], -between(0, 1)), between(5 * 60 + 30, 6 * 60 + 45));
        leaveRows.push({
          studentId: r.student.id,
          type: sick ? "SAKIT" : "IZIN",
          dateFrom: date(span[0]),
          dateTo: date(span.at(-1)!),
          reason: pick(sick ? SICK_REASONS : LEAVE_REASONS),
          status,
          createdBy: r.student.userId,
          createdAt,
          reviewedBy: status === "PENDING" ? null : homeroomUserOf(r.classId),
          reviewedAt: status === "PENDING" ? null : new Date(createdAt.getTime() + between(1, 6) * 3600_000),
        });
        for (const d of span) {
          taken.add(d);
          if (status !== "REJECTED") excused.add(`${r.student.id}|${d}`);
        }
      }
    }
    // Dispensasi: dua siswa per kelas XI RPL ikut lomba, dibuat dan disetujui guru pembina.
    if (days.length > 5 && newTeacherIds.length) {
      const lombaDay = days[Math.floor(days.length / 2)];
      const pembinaUser = teacherUserId.get(newTeacherIds[2] ?? newTeacherIds[0])!;
      const createdAt = at(shiftDate(lombaDay, -3), 13 * 60);
      const peserta = classes
        .filter((c) => majorCode.get(c.majorId) === "RPL" && c.grade === 11)
        .flatMap((c) => (studentsByClass.get(c.id) ?? []).slice(0, 2));
      for (const s of peserta) {
        const clash = leaveRows.some(
          (l) =>
            l.studentId === s.id && l.status !== "REJECTED" && isoDate(l.dateFrom) <= lombaDay && isoDate(l.dateTo) >= lombaDay,
        );
        if (clash) continue;
        leaveRows.push({
          studentId: s.id,
          type: "DISPENSASI",
          dateFrom: date(lombaDay),
          dateTo: date(lombaDay),
          reason: "Mengikuti Lomba Kompetensi Siswa tingkat kota bidang Web Technologies.",
          status: "APPROVED",
          createdBy: pembinaUser,
          createdAt,
          reviewedBy: pembinaUser,
          reviewedAt: createdAt,
        });
        excused.add(`${s.id}|${lombaDay}`);
      }
    }
    const leaves = leaveRows.length ? await tx.insert(schema.leaveRequests).values(leaveRows).returning() : [];

    // Catatan "tidak jelas" dari guru mapel untuk dua izin yang masih menunggu.
    for (const l of leaves.filter((l) => l.status === "PENDING" && l.type === "IZIN").slice(0, 2)) {
      const classId = roster.find((r) => r.student.id === l.studentId)?.classId;
      const lesson = schedules.find((s) => s.classId === classId);
      if (!lesson) continue;
      await tx.insert(schema.leaveConcerns).values({
        leaveRequestId: l.id,
        teacherId: lesson.teacherId,
        note: "Minggu lalu siswa ini juga izin dengan alasan yang sama, mohon dicek ke orang tua.",
      });
    }

    // Sesi (sudah ditutup) beserta absen dan titik GPS-nya.
    let sessionCount = 0;
    let attendanceCount = 0;
    const gpsPoint = () => {
      const latitude = school.lat + (rand() - 0.5) * 0.0008;
      const longitude = school.lng + (rand() - 0.5) * 0.0008;
      const distanceM = Math.round(Math.hypot((latitude - school.lat) * 111_320, (longitude - school.lng) * 110_570));
      return { latitude, longitude, accuracyM: between(5, 30), distanceM, insideRadius: distanceM <= 100 };
    };
    async function recordSession(
      session: typeof schema.attendanceSessions.$inferInsert,
      day: string,
      students: { id: number }[],
      window: { start: number; end: number; checkoutFrom: number },
    ) {
      const [row] = await tx.insert(schema.attendanceSessions).values(session).returning({ id: schema.attendanceSessions.id });
      sessionCount++;
      const rows: (typeof schema.attendance.$inferInsert)[] = [];
      for (const s of students) {
        if (excused.has(`${s.id}|${day}`)) continue;
        const p = profile.get(s.id) ?? "rajin";
        if (chance(ABSENT_CHANCE[p])) continue; // alpa: tidak ada baris absen
        const late = chance(LATE_CHANCE[p]);
        const checkIn = late
          ? at(day, window.start + LATE_AFTER_MINUTES + between(1, 25))
          : at(day, window.start - between(0, 10) + between(0, LATE_AFTER_MINUTES - 1));
        const manual = chance(0.04);
        const checkOut = chance(p === "perhatian" ? 0.8 : 0.95) ? at(day, between(window.checkoutFrom, window.end + 5)) : null;
        rows.push({
          sessionId: row.id,
          studentId: s.id,
          status: late ? "TERLAMBAT" : "HADIR",
          checkInAt: checkIn,
          checkOutAt: checkOut,
          method: manual ? "MANUAL" : "QR",
          manualReason: manual ? pick(MANUAL_REASONS) : null,
        });
      }
      if (!rows.length) return;
      const inserted = await tx.insert(schema.attendance).values(rows).returning();
      attendanceCount += inserted.length;
      const events: (typeof schema.attendanceEvents.$inferInsert)[] = [];
      for (const a of inserted) {
        if (a.method === "MANUAL") continue;
        events.push({ attendanceId: a.id, eventType: "CHECK_IN", recordedAt: a.checkInAt!, ...gpsPoint() });
        if (a.checkOutAt) events.push({ attendanceId: a.id, eventType: "CHECK_OUT", recordedAt: a.checkOutAt, ...gpsPoint() });
      }
      if (events.length) await tx.insert(schema.attendanceEvents).values(events);
    }

    const dailyStart = hhmmToMinutes(DAILY.start);
    const dailyEnd = hhmmToMinutes(DAILY.end);
    for (const day of days) {
      for (const c of classes) {
        const students = studentsByClass.get(c.id) ?? [];
        // Absen harian wali kelas.
        if (c.homeroomTeacherId && chance(0.95)) {
          await recordSession(
            {
              teacherId: c.homeroomTeacherId,
              classId: c.id,
              qrToken: randomBytes(24).toString("base64url"),
              openedAt: at(day, dailyStart - between(5, 15)),
              expiresAt: at(day, dailyEnd, 0),
              status: "CLOSED",
              startTime: time(DAILY.start),
              endTime: time(DAILY.end),
              sessionDate: date(day),
            },
            day,
            students,
            { start: dailyStart, end: dailyEnd, checkoutFrom: dailyEnd - DAILY.checkoutMinutes },
          );
        }
        // Sesi pelajaran. Sesekali guru tidak membuka sesi.
        for (const s of schedules.filter((x) => x.classId === c.id && x.day === weekday(day))) {
          if (!chance(0.92)) continue;
          const start = minutesOf(s.startTime);
          const end = minutesOf(s.endTime);
          await recordSession(
            {
              teacherId: s.teacherId,
              scheduleId: s.id,
              qrToken: randomBytes(24).toString("base64url"),
              openedAt: at(day, start - between(0, 5)),
              expiresAt: at(day, end, 0),
              status: "CLOSED",
              sessionDate: date(day),
            },
            day,
            students,
            { start, end, checkoutFrom: start + Math.round(((end - start) * 67) / 100) },
          );
        }
      }
    }

    // ---------- Catatan BK untuk siswa yang perlu perhatian ----------
    const notes = roster
      .filter((r) => profile.get(r.student.id) === "perhatian")
      .slice(0, 6)
      .map((r, i) => ({
        studentId: r.student.id,
        counselorId: counselor.id,
        date: date(days[Math.max(0, days.length - 1 - i * 2)] ?? today),
        note: BK_NOTES[i % BK_NOTES.length],
        status: i % 2 === 0 ? ("DIPROSES" as const) : ("SELESAI" as const),
      }));
    if (notes.length) await tx.insert(schema.counselingNotes).values(notes);

    return {
      classes: classes.length,
      students: newStudents,
      parents: newParents,
      lastParent: parentNo - 1,
      schedules: newSchedules.length,
      days: days.length,
      sessions: sessionCount,
      attendance: attendanceCount,
      leaves: leaves.length,
      notes: notes.length,
    };
  });

  console.log("Seed demo selesai.");
  console.log(
    `+${NEW_TEACHERS.length} guru (guru3-guru${NEW_TEACHERS.length + 2}), ${summary.classes} kelas, +${summary.students} siswa, +${summary.parents} orang tua (ortu3-ortu${summary.lastParent}).`,
  );
  console.log(
    `+${summary.schedules} jadwal. Riwayat ${summary.days} hari sekolah: ${summary.sessions} sesi, ${summary.attendance} absen, ${summary.leaves} izin/sakit/dispensasi, ${summary.notes} catatan BK.`,
  );
  console.log(`Semua akun memakai password: ${DEV_PASSWORD}. Username siswa = NIS (lihat menu Siswa).`);
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}
