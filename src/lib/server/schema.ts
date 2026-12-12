// Skema database untuk Drizzle (MG-04). Dibuat dari `drizzle-kit pull` terhadap database hasil migrasi
// Prisma, lalu dirapikan supaya hasil bacanya sama dengan Prisma (docs/arsip/migrasi-sveltekit.md bagian 10).
//
// Sejak MG-17, file ini sumber struktur database. Setelah mengubahnya, buat migrasi dengan
// `npm run db:generate -- --name <nama-perubahan>`, periksa SQL-nya di drizzle/, lalu jalankan `npm run db:migrate`.
//
// Aturan perapian:
// - Nama properti camelCase seperti di Prisma (`classId`); nama kolom di database tetap `class_id`.
// - Kolom `date` memakai mode "date": Date tengah malam UTC, sama dengan Prisma.
// - Kolom `timestamp` memakai mode "date" dan dibaca sebagai UTC (Drizzle menambahkan "+0000").
// - Kolom `time` memakai `timeOfDay` di bawah: Date tanggal 1 Januari 1970 UTC, sama dengan Prisma.
// - Koordinat `numeric` memakai mode "number" (Prisma: Decimal, bawaan Drizzle: teks).
// - `@updatedAt` Prisma menjadi `.$onUpdate()`, yang juga mengisi kolom saat insert.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import {
  ATTENDANCE_METHOD_VALUES,
  ATTENDANCE_STATUS_VALUES,
  COUNSELING_STATUS_VALUES,
  EVENT_TYPE_VALUES,
  GENDER_VALUES,
  LEAVE_STATUS_VALUES,
  LEAVE_TYPE_VALUES,
  ROLE_VALUES,
  SCHOOL_EVENT_TYPE_VALUES,
  SESSION_STATUS_VALUES,
  STUDENT_STATUS_VALUES,
  SUBJECT_GROUP_VALUES,
} from "#lib/enums.js";

/** Nilai kolom JSON (pengganti `Prisma.JsonValue`). */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/**
 * Kolom `time(0)`: jam lokal sekolah tanpa tanggal. Drizzle bawaannya mengembalikan teks "07:30:00",
 * sedangkan Prisma mengembalikan Date tanggal 1 Januari 1970 UTC. Tipe ini meniru Prisma, supaya kode
 * jadwal yang disalin dari aplikasi lama (misalnya `schedule-time.ts`) tetap benar.
 */
const timeOfDay = customType<{ data: Date; driverData: string }>({
  dataType: () => "time(0)",
  // Bagian jam UTC dari Date, misalnya 1970-01-01T07:30:00Z -> "07:30:00" (sama dengan cara Prisma menulis).
  toDriver: (value) => value.toISOString().slice(11, 19),
  // "07:30:00" -> 1970-01-01T07:30:00Z. Dipakai juga untuk hasil relational query (JSON).
  fromDriver: (value) => new Date(`1970-01-01T${value}Z`),
});

/** Timestamp seperti `DateTime` Prisma: `timestamp(3)` tanpa zona waktu, isinya waktu UTC. */
const utcTimestamp = (name: string) => timestamp(name, { precision: 3, mode: "date" });

/** Tanggal seperti `DateTime @db.Date` Prisma: Date tengah malam UTC. */
const dateOnly = (name: string) => date(name, { mode: "date" });

/** Koordinat GPS `numeric(10, 7)` sebagai angka. */
const coordinate = (name: string) => numeric(name, { precision: 10, scale: 7, mode: "number" });

// ---------- Enum ----------

export const role = pgEnum("Role", ROLE_VALUES);
export const sessionStatus = pgEnum("SessionStatus", SESSION_STATUS_VALUES);
export const attendanceStatus = pgEnum("AttendanceStatus", ATTENDANCE_STATUS_VALUES);
export const attendanceMethod = pgEnum("AttendanceMethod", ATTENDANCE_METHOD_VALUES);
export const eventType = pgEnum("EventType", EVENT_TYPE_VALUES);
export const leaveType = pgEnum("LeaveType", LEAVE_TYPE_VALUES);
export const leaveStatus = pgEnum("LeaveStatus", LEAVE_STATUS_VALUES);
export const schoolEventType = pgEnum("SchoolEventType", SCHOOL_EVENT_TYPE_VALUES);
export const counselingStatus = pgEnum("CounselingStatus", COUNSELING_STATUS_VALUES);
export const studentStatus = pgEnum("StudentStatus", STUDENT_STATUS_VALUES);
export const gender = pgEnum("Gender", GENDER_VALUES);
export const subjectGroup = pgEnum("SubjectGroup", SUBJECT_GROUP_VALUES);

// ---------- Akun dan profil ----------

export const users = pgTable(
  "users",
  {
    id: serial().primaryKey(),
    username: varchar({ length: 50 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: role().notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    /** Wajib mengganti password sebelum memakai aplikasi (siswa hasil impor dengan password awal = NIS). */
    mustChangePassword: boolean("must_change_password").default(false).notNull(),
  },
  (table) => [uniqueIndex("users_username_key").using("btree", table.username.asc().nullsLast())],
);

/**
 * Sesi login per perangkat. Token di cookie hanya berlaku selama barisnya masih ada, jadi Keluar benar-benar
 * mematikan token perangkat itu, dan ganti password atau akun dinonaktifkan mematikan sesi di perangkat lain.
 * `id` juga tertulis di token (`sid`). Baris yang sudah kedaluwarsa dibersihkan saat pemiliknya login lagi.
 */
export const loginSessions = pgTable(
  "login_sessions",
  {
    id: varchar({ length: 32 }).primaryKey(),
    userId: integer("user_id").notNull(),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    expiresAt: utcTimestamp("expires_at").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "login_sessions_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("login_sessions_user_id_idx").using("btree", table.userId.asc().nullsLast()),
  ],
);

export const admins = pgTable(
  "admins",
  {
    id: serial().primaryKey(),
    userId: integer("user_id").notNull(),
    name: varchar({ length: 100 }).notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "admins_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("admins_user_id_key").using("btree", table.userId.asc().nullsLast()),
  ],
);

export const teachers = pgTable(
  "teachers",
  {
    id: serial().primaryKey(),
    userId: integer("user_id").notNull(),
    nip: varchar({ length: 30 }).notNull(),
    name: varchar({ length: 100 }).notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "teachers_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("teachers_nip_key").using("btree", table.nip.asc().nullsLast()),
    uniqueIndex("teachers_user_id_key").using("btree", table.userId.asc().nullsLast()),
  ],
);

/** Profil Guru BK (peran COUNSELOR). */
export const counselors = pgTable(
  "counselors",
  {
    id: serial().primaryKey(),
    userId: integer("user_id").notNull(),
    nip: varchar({ length: 30 }).notNull(),
    name: varchar({ length: 100 }).notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "counselors_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("counselors_nip_key").using("btree", table.nip.asc().nullsLast()),
    uniqueIndex("counselors_user_id_key").using("btree", table.userId.asc().nullsLast()),
  ],
);

export const parents = pgTable(
  "parents",
  {
    id: serial().primaryKey(),
    userId: integer("user_id").notNull(),
    name: varchar({ length: 100 }).notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "parents_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("parents_user_id_key").using("btree", table.userId.asc().nullsLast()),
  ],
);

export const students = pgTable(
  "students",
  {
    id: serial().primaryKey(),
    userId: integer("user_id").notNull(),
    parentId: integer("parent_id"),
    /** Nomor induk lokal sekolah, sekaligus username login. */
    nis: varchar({ length: 30 }).notNull(),
    name: varchar({ length: 100 }).notNull(),
    /** Tahun masuk (angkatan), misalnya 2026. */
    entryYear: smallint("entry_year"),
    gender: gender(),
    /** Nomor Induk Siswa Nasional (10 digit). Boleh kosong sampai diisi TU. */
    nisn: varchar({ length: 10 }),
    status: studentStatus().default("AKTIF").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.parentId], foreignColumns: [parents.id], name: "students_parent_id_fkey" })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "students_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("students_nis_key").using("btree", table.nis.asc().nullsLast()),
    uniqueIndex("students_nisn_key").using("btree", table.nisn.asc().nullsLast()),
    uniqueIndex("students_user_id_key").using("btree", table.userId.asc().nullsLast()),
    check("students_nisn_check", sql`((nisn IS NULL) OR ((nisn)::text ~ '^[0-9]{10}$'::text))`),
  ],
);

// ---------- Data master sekolah ----------

/** Tahun ajaran, misalnya 2026/2027. Tahun ajaran berjalan ditentukan dari tanggal (D-09). */
export const academicYears = pgTable(
  "academic_years",
  {
    id: serial().primaryKey(),
    /** "2026/2027" */
    name: varchar({ length: 9 }).notNull(),
    startDate: dateOnly("start_date").notNull(),
    endDate: dateOnly("end_date").notNull(),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    uniqueIndex("academic_years_name_key").using("btree", table.name.asc().nullsLast()),
    check("academic_years_date_range_check", sql`(end_date > start_date)`),
  ],
);

/** Semester di dalam tahun ajaran. Semester berjalan ditentukan dari tanggal (D-09). */
export const semesters = pgTable(
  "semesters",
  {
    id: serial().primaryKey(),
    academicYearId: integer("academic_year_id").notNull(),
    /** 1 = Ganjil, 2 = Genap */
    number: smallint().notNull(),
    startDate: dateOnly("start_date").notNull(),
    endDate: dateOnly("end_date").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.academicYearId], foreignColumns: [academicYears.id], name: "semesters_academic_year_id_fkey" })
      .onUpdate("cascade")
      .onDelete("cascade"),
    uniqueIndex("semesters_academic_year_id_number_key").using(
      "btree",
      table.academicYearId.asc().nullsLast(),
      table.number.asc().nullsLast(),
    ),
    index("semesters_start_date_idx").using("btree", table.startDate.asc().nullsLast()),
    check("semesters_date_range_check", sql`(end_date >= start_date)`),
    check("semesters_number_check", sql`(number = ANY (ARRAY[1, 2]))`),
  ],
);

/** Jurusan (kompetensi/konsentrasi keahlian), misalnya RPL. */
export const majors = pgTable(
  "majors",
  {
    id: serial().primaryKey(),
    code: varchar({ length: 10 }).notNull(),
    name: varchar({ length: 100 }).notNull(),
  },
  (table) => [uniqueIndex("majors_code_key").using("btree", table.code.asc().nullsLast())],
);

/** Kelas (rombongan belajar) dalam satu tahun ajaran, misalnya "XI RPL 1" tahun 2026/2027. */
export const classes = pgTable(
  "classes",
  {
    id: serial().primaryKey(),
    academicYearId: integer("academic_year_id").notNull(),
    /** Tingkat: 10, 11, 12 (13 untuk SMK 4 tahun). */
    grade: smallint().notNull(),
    majorId: integer("major_id").notNull(),
    /** Nomor rombel: 1 untuk "XI RPL 1". Dipakai untuk mengusulkan kelas tujuan saat kenaikan kelas. */
    section: smallint().notNull(),
    name: varchar({ length: 30 }).notNull(),
    homeroomTeacherId: integer("homeroom_teacher_id"),
  },
  (table) => [
    foreignKey({ columns: [table.academicYearId], foreignColumns: [academicYears.id], name: "classes_academic_year_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.homeroomTeacherId], foreignColumns: [teachers.id], name: "classes_homeroom_teacher_id_fkey" })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({ columns: [table.majorId], foreignColumns: [majors.id], name: "classes_major_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("classes_academic_year_id_name_key").using(
      "btree",
      table.academicYearId.asc().nullsLast(),
      table.name.asc().nullsLast(),
    ),
    index("classes_homeroom_teacher_id_idx").using("btree", table.homeroomTeacherId.asc().nullsLast()),
    check("classes_grade_check", sql`((grade >= 10) AND (grade <= 13))`),
    check("classes_section_check", sql`(section >= 1)`),
  ],
);

/**
 * Riwayat kelas siswa. Rentang tanggal satu siswa tidak boleh tumpang tindih.
 *
 * Aturan itu berupa EXCLUDE di database (migrasi manual `drizzle/20261205222515_aturan_manual`, butuh ekstensi
 * `btree_gist`):
 *   ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_no_overlap"
 *     EXCLUDE USING gist ("student_id" WITH =, daterange("joined_at", "left_at", '[]') WITH &&);
 * Drizzle tidak bisa menulis EXCLUDE di skema. `drizzle-kit pull` membacanya sebagai index GiST biasa,
 * yang sengaja tidak ditulis di sini: jika ditulis, migrasi Drizzle akan membuat index biasa yang tidak
 * menolak tumpang tindih. Karena itu SQL-nya ditulis manual (`drizzle-kit generate --custom`). Pelanggarannya (kode 23P01)
 * ditangkap dengan `isExclusionViolation` (#lib/server/db-errors.ts).
 */
export const classEnrollments = pgTable(
  "class_enrollments",
  {
    id: serial().primaryKey(),
    studentId: integer("student_id").notNull(),
    classId: integer("class_id").notNull(),
    /** Hari pertama di kelas ini. */
    joinedAt: dateOnly("joined_at").notNull(),
    /** Hari terakhir di kelas ini (inklusif). Kosong = masih di kelas ini. */
    leftAt: dateOnly("left_at"),
  },
  (table) => [
    foreignKey({ columns: [table.classId], foreignColumns: [classes.id], name: "class_enrollments_class_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.studentId], foreignColumns: [students.id], name: "class_enrollments_student_id_fkey" })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("class_enrollments_class_id_joined_at_idx").using(
      "btree",
      table.classId.asc().nullsLast(),
      table.joinedAt.asc().nullsLast(),
    ),
    index("class_enrollments_student_id_joined_at_idx").using(
      "btree",
      table.studentId.asc().nullsLast(),
      table.joinedAt.asc().nullsLast(),
    ),
    check("class_enrollments_date_range_check", sql`((left_at IS NULL) OR (left_at >= joined_at))`),
  ],
);

/** Mata pelajaran. Nama unik tanpa membedakan huruf besar (`name_key`). */
export const subjects = pgTable(
  "subjects",
  {
    id: serial().primaryKey(),
    name: varchar({ length: 100 }).notNull(),
    /** Nama yang dinormalkan (huruf kecil, spasi tunggal) untuk mencegah duplikat seperti "Basis data" vs "Basis Data". */
    nameKey: varchar("name_key", { length: 100 }).notNull(),
    code: varchar({ length: 20 }),
    group: subjectGroup().default("UMUM").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
  },
  (table) => [uniqueIndex("subjects_name_key_key").using("btree", table.nameKey.asc().nullsLast())],
);

// ---------- Jadwal dan lokasi ----------

/** Jadwal pelajaran per semester (D-07). Kelas dan mapel dikunci setelah jadwal dipakai sesi. */
export const schedules = pgTable(
  "schedules",
  {
    id: serial().primaryKey(),
    teacherId: integer("teacher_id").notNull(),
    /** 1 = Senin ... 7 = Minggu */
    day: smallint().notNull(),
    /** Waktu lokal sekolah (APP_TIMEZONE) */
    startTime: timeOfDay("start_time").notNull(),
    endTime: timeOfDay("end_time").notNull(),
    classId: integer("class_id").notNull(),
    /** Jadwal nonaktif tidak tampil di beranda guru dan tidak bisa dibuka sesinya. Sesi lamanya tetap ada. */
    isActive: boolean("is_active").default(true).notNull(),
    semesterId: integer("semester_id").notNull(),
    subjectId: integer("subject_id").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.classId], foreignColumns: [classes.id], name: "schedules_class_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.semesterId], foreignColumns: [semesters.id], name: "schedules_semester_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.subjectId], foreignColumns: [subjects.id], name: "schedules_subject_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.teacherId], foreignColumns: [teachers.id], name: "schedules_teacher_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("schedules_class_id_day_idx").using("btree", table.classId.asc().nullsLast(), table.day.asc().nullsLast()),
    index("schedules_semester_id_day_idx").using("btree", table.semesterId.asc().nullsLast(), table.day.asc().nullsLast()),
    index("schedules_teacher_id_day_idx").using("btree", table.teacherId.asc().nullsLast(), table.day.asc().nullsLast()),
    check("schedules_time_range_check", sql`(end_time > start_time)`),
  ],
);

/** Lokasi sekolah untuk validasi GPS. Hanya satu yang boleh aktif (index unik sebagian). */
export const schoolLocations = pgTable(
  "school_locations",
  {
    id: serial().primaryKey(),
    name: varchar({ length: 100 }).notNull(),
    latitude: coordinate("latitude").notNull(),
    longitude: coordinate("longitude").notNull(),
    radiusM: integer("radius_m").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
  },
  () => [
    // Ditulis `(true)`, bukan `true`: drizzle-kit menyalin teks ini apa adanya ke `CREATE INDEX ... (...)`, dan
    // PostgreSQL hanya menerima ekspresi di daftar kolom index jika diberi kurung sendiri, seperti di migrasi Prisma.
    uniqueIndex("school_locations_single_active_key")
      .using("btree", sql`(true)`)
      .where(sql`is_active`),
  ],
);

/** Kalender sekolah: hari libur dan kegiatan. */
export const schoolEvents = pgTable(
  "school_events",
  {
    id: serial().primaryKey(),
    name: varchar({ length: 100 }).notNull(),
    type: schoolEventType().notNull(),
    dateFrom: dateOnly("date_from").notNull(),
    dateTo: dateOnly("date_to").notNull(),
    /** Guru penanggung jawab sesi kegiatan. Kosong = kegiatan tanpa absensi. */
    teacherId: integer("teacher_id"),
    /** Jam kegiatan (waktu lokal sekolah), wajib jika ada penanggung jawab. */
    startTime: timeOfDay("start_time"),
    endTime: timeOfDay("end_time"),
    /** Lokasi kegiatan di luar sekolah (opsional). Kosong = lokasi sekolah yang aktif. */
    latitude: coordinate("latitude"),
    longitude: coordinate("longitude"),
    radiusM: integer("radius_m"),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.teacherId], foreignColumns: [teachers.id], name: "school_events_teacher_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("school_events_date_from_date_to_idx").using("btree", table.dateFrom.asc().nullsLast(), table.dateTo.asc().nullsLast()),
    check("school_events_date_range_check", sql`(date_to >= date_from)`),
  ],
);

/** Kelas yang terdampak acara kalender. Tidak ada baris = semua kelas di tahun ajaran tanggal kegiatan. */
export const schoolEventClasses = pgTable(
  "school_event_classes",
  {
    eventId: integer("event_id").notNull(),
    classId: integer("class_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.classId], name: "school_event_classes_pkey" }),
    foreignKey({ columns: [table.classId], foreignColumns: [classes.id], name: "school_event_classes_class_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.eventId], foreignColumns: [schoolEvents.id], name: "school_event_classes_event_id_fkey" })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("school_event_classes_class_id_idx").using("btree", table.classId.asc().nullsLast()),
  ],
);

/** Pengaturan yang diubah Admin TU dari aplikasi (misalnya batas "siswa perlu perhatian"). */
export const appSettings = pgTable("app_settings", {
  key: varchar({ length: 50 }).primaryKey(),
  value: jsonb().$type<JsonValue>().notNull(),
  /** `@updatedAt` di Prisma: diisi aplikasi, bukan database (kolomnya tidak punya default). */
  updatedAt: utcTimestamp("updated_at")
    .notNull()
    .$onUpdate(() => new Date()),
});

// ---------- Absensi ----------

/** Sesi pelajaran (schedule_id) atau sesi kegiatan (event_id). Tepat satu yang terisi (CHECK). */
export const attendanceSessions = pgTable(
  "attendance_sessions",
  {
    id: serial().primaryKey(),
    teacherId: integer("teacher_id").notNull(),
    scheduleId: integer("schedule_id"),
    qrToken: varchar("qr_token", { length: 100 }).notNull(),
    openedAt: utcTimestamp("opened_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    expiresAt: utcTimestamp("expires_at").notNull(),
    status: sessionStatus().default("ACTIVE").notNull(),
    eventId: integer("event_id"),
    /** D-28: kelas untuk absen harian wali kelas (absen pagi dan absen pulang). */
    classId: integer("class_id"),
    /**
     * D-28: jam masuk dan jam pulang absen harian, disalin dari Pengaturan saat sesi dibuka supaya sesi lama tidak
     * berubah jika pengaturannya diganti. Kosong untuk sesi pelajaran dan kegiatan (jamnya di jadwal/kegiatan).
     */
    startTime: timeOfDay("start_time"),
    endTime: timeOfDay("end_time"),
    /** Tanggal lokal sekolah saat sesi dibuka. Satu sesi per jadwal/kegiatan/kelas per tanggal. */
    sessionDate: dateOnly("session_date").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.eventId], foreignColumns: [schoolEvents.id], name: "attendance_sessions_event_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.scheduleId], foreignColumns: [schedules.id], name: "attendance_sessions_schedule_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.classId], foreignColumns: [classes.id], name: "attendance_sessions_class_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.teacherId], foreignColumns: [teachers.id], name: "attendance_sessions_teacher_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("attendance_sessions_event_id_session_date_key").using(
      "btree",
      table.eventId.asc().nullsLast(),
      table.sessionDate.asc().nullsLast(),
    ),
    uniqueIndex("attendance_sessions_class_id_session_date_key").using(
      "btree",
      table.classId.asc().nullsLast(),
      table.sessionDate.asc().nullsLast(),
    ),
    uniqueIndex("attendance_sessions_qr_token_key").using("btree", table.qrToken.asc().nullsLast()),
    uniqueIndex("attendance_sessions_schedule_id_session_date_key").using(
      "btree",
      table.scheduleId.asc().nullsLast(),
      table.sessionDate.asc().nullsLast(),
    ),
    index("attendance_sessions_session_date_idx").using("btree", table.sessionDate.asc().nullsLast()),
    index("attendance_sessions_status_expires_at_idx").using(
      "btree",
      table.status.asc().nullsLast(),
      table.expiresAt.asc().nullsLast(),
    ),
    // Tepat satu sumber: jadwal pelajaran, kegiatan, atau kelas (absen harian, D-28).
    check("attendance_sessions_source_check", sql`(num_nonnulls(schedule_id, event_id, class_id) = 1)`),
    check(
      "attendance_sessions_daily_hours_check",
      sql`((class_id IS NULL) OR ((start_time IS NOT NULL) AND (end_time IS NOT NULL) AND (end_time > start_time)))`,
    ),
  ],
);

export const attendance = pgTable(
  "attendance",
  {
    id: serial().primaryKey(),
    sessionId: integer("session_id").notNull(),
    studentId: integer("student_id").notNull(),
    checkInAt: utcTimestamp("check_in_at"),
    checkOutAt: utcTimestamp("check_out_at"),
    status: attendanceStatus().notNull(),
    /** Alasan absen manual (wajib jika method = MANUAL). */
    manualReason: varchar("manual_reason", { length: 200 }),
    method: attendanceMethod().default("QR").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.sessionId], foreignColumns: [attendanceSessions.id], name: "attendance_session_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.studentId], foreignColumns: [students.id], name: "attendance_student_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("attendance_session_id_student_id_key").using(
      "btree",
      table.sessionId.asc().nullsLast(),
      table.studentId.asc().nullsLast(),
    ),
    index("attendance_student_id_check_in_at_idx").using(
      "btree",
      table.studentId.asc().nullsLast(),
      table.checkInAt.asc().nullsLast(),
    ),
    check("attendance_manual_reason_check", sql`((method <> 'MANUAL'::"AttendanceMethod") OR (manual_reason IS NOT NULL))`),
  ],
);

export const attendanceEvents = pgTable(
  "attendance_events",
  {
    id: serial().primaryKey(),
    attendanceId: integer("attendance_id").notNull(),
    eventType: eventType("event_type").notNull(),
    recordedAt: utcTimestamp("recorded_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    latitude: coordinate("latitude").notNull(),
    longitude: coordinate("longitude").notNull(),
    accuracyM: doublePrecision("accuracy_m"),
    distanceM: doublePrecision("distance_m"),
    insideRadius: boolean("inside_radius").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.attendanceId], foreignColumns: [attendance.id], name: "attendance_events_attendance_id_fkey" })
      .onUpdate("cascade")
      .onDelete("cascade"),
    index("attendance_events_attendance_id_recorded_at_idx").using(
      "btree",
      table.attendanceId.asc().nullsLast(),
      table.recordedAt.asc().nullsLast(),
    ),
  ],
);

// ---------- Izin/sakit/dispensasi, BK, dan audit ----------

/**
 * Izin/sakit/dispensasi. Pengajuan yang menunggu atau disetujui milik satu siswa tidak boleh bertumpang tindih
 * tanggalnya. Aturannya berupa EXCLUDE di database (migrasi manual `drizzle/20261210222305_izin_tidak_tumpang_tindih`),
 * dengan alasan yang sama seperti class_enrollments di atas:
 *   ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_no_overlap"
 *     EXCLUDE USING gist ("student_id" WITH =, daterange("date_from", "date_to", '[]') WITH &&)
 *     WHERE ("status" IN ('PENDING', 'APPROVED'));
 */
export const leaveRequests = pgTable(
  "leave_requests",
  {
    id: serial().primaryKey(),
    studentId: integer("student_id").notNull(),
    type: leaveType().notNull(),
    dateFrom: dateOnly("date_from").notNull(),
    dateTo: dateOnly("date_to").notNull(),
    reason: text().notNull(),
    status: leaveStatus().default("PENDING").notNull(),
    /** Yang menyetujui/menolak. Untuk dispensasi sama dengan pembuatnya. */
    reviewedBy: integer("reviewed_by"),
    reviewedAt: utcTimestamp("reviewed_at"),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    /** Pembuat pengajuan: siswa (izin/sakit) atau guru/Admin TU (dispensasi). */
    createdBy: integer("created_by").notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.createdBy], foreignColumns: [users.id], name: "leave_requests_created_by_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.reviewedBy], foreignColumns: [users.id], name: "leave_requests_reviewed_by_fkey" })
      .onUpdate("cascade")
      .onDelete("set null"),
    foreignKey({ columns: [table.studentId], foreignColumns: [students.id], name: "leave_requests_student_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("leave_requests_student_id_date_from_idx").using(
      "btree",
      table.studentId.asc().nullsLast(),
      table.dateFrom.asc().nullsLast(),
    ),
    check("leave_requests_date_range_check", sql`(date_to >= date_from)`),
  ],
);

/**
 * I4-16 (DB-16): lampiran surat izin atau surat dokter, satu per pengajuan. Filenya disimpan di folder
 * `UPLOAD_DIR` dengan nama acak (`file_name`), bukan di database. Lampiran yang diganti langsung dihapus
 * filenya. Setelah masa simpan berakhir, filenya dihapus dan `deleted_at` diisi, tetapi barisnya tetap ada
 * agar halaman bisa menjelaskan bahwa lampirannya sudah dihapus.
 */
export const leaveAttachments = pgTable(
  "leave_attachments",
  {
    id: serial().primaryKey(),
    leaveRequestId: integer("leave_request_id").notNull(),
    /** Nama file di folder lampiran, acak. Tidak memuat nama atau NIS siswa. */
    fileName: varchar("file_name", { length: 100 }).notNull(),
    /** `image/jpeg`, `image/png`, atau `application/pdf`, dari isi file (bukan dari nama file). */
    mimeType: varchar("mime_type", { length: 50 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    uploadedBy: integer("uploaded_by").notNull(),
    uploadedAt: utcTimestamp("uploaded_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    /** Diisi saat file dihapus karena masa simpan berakhir. */
    deletedAt: utcTimestamp("deleted_at"),
  },
  (table) => [
    foreignKey({
      columns: [table.leaveRequestId],
      foreignColumns: [leaveRequests.id],
      name: "leave_attachments_leave_request_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({ columns: [table.uploadedBy], foreignColumns: [users.id], name: "leave_attachments_uploaded_by_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("leave_attachments_leave_request_id_key").using("btree", table.leaveRequestId.asc().nullsLast()),
    uniqueIndex("leave_attachments_file_name_key").using("btree", table.fileName.asc().nullsLast()),
  ],
);

/**
 * Permintaan 13 Desember 2026: guru mapel yang mengajar kelas siswa menandai izin/sakit yang masih menunggu sebagai
 * "tidak jelas", beserta alasannya. Keputusan tetap di wali kelas (D-25); catatan ini tampil di halaman konfirmasi.
 * Satu guru satu catatan per pengajuan; mengirim lagi mengganti catatannya.
 */
export const leaveConcerns = pgTable(
  "leave_concerns",
  {
    id: serial().primaryKey(),
    leaveRequestId: integer("leave_request_id").notNull(),
    teacherId: integer("teacher_id").notNull(),
    note: text().notNull(),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.leaveRequestId],
      foreignColumns: [leaveRequests.id],
      name: "leave_concerns_leave_request_id_fkey",
    })
      .onUpdate("cascade")
      .onDelete("cascade"),
    foreignKey({ columns: [table.teacherId], foreignColumns: [teachers.id], name: "leave_concerns_teacher_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    uniqueIndex("leave_concerns_leave_request_id_teacher_id_key").using(
      "btree",
      table.leaveRequestId.asc().nullsLast(),
      table.teacherId.asc().nullsLast(),
    ),
  ],
);

/** Catatan tindak lanjut Guru BK per siswa. Hanya terlihat oleh BK dan wali kelas siswa. */
export const counselingNotes = pgTable(
  "counseling_notes",
  {
    id: serial().primaryKey(),
    studentId: integer("student_id").notNull(),
    counselorId: integer("counselor_id").notNull(),
    date: dateOnly("date").notNull(),
    note: text().notNull(),
    status: counselingStatus().default("DIPROSES").notNull(),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    /** `@updatedAt` di Prisma: diisi aplikasi, bukan database (kolomnya tidak punya default). */
    updatedAt: utcTimestamp("updated_at")
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    foreignKey({ columns: [table.counselorId], foreignColumns: [counselors.id], name: "counseling_notes_counselor_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    foreignKey({ columns: [table.studentId], foreignColumns: [students.id], name: "counseling_notes_student_id_fkey" })
      .onUpdate("cascade")
      .onDelete("restrict"),
    index("counseling_notes_student_id_date_idx").using("btree", table.studentId.asc().nullsLast(), table.date.asc().nullsLast()),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial().primaryKey(),
    userId: integer("user_id"),
    action: varchar({ length: 50 }).notNull(),
    entity: varchar({ length: 50 }),
    entityId: integer("entity_id"),
    detail: jsonb().$type<JsonValue>(),
    ipAddress: varchar("ip_address", { length: 45 }),
    createdAt: utcTimestamp("created_at")
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    foreignKey({ columns: [table.userId], foreignColumns: [users.id], name: "audit_logs_user_id_fkey" })
      .onUpdate("cascade")
      .onDelete("set null"),
    index("audit_logs_user_id_created_at_idx").using("btree", table.userId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
  ],
);
