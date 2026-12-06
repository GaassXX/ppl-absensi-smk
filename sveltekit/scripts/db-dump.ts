// `npm run db:dump` (MG-04 di docs/6-migrasi-sveltekit.md): membaca isi semua tabel lewat Drizzle dan
// menyimpannya ke ../backups/db-dump-drizzle.json. Pasangannya, scripts/db-dump.ts di folder utama, membaca
// database yang sama lewat Prisma. Kedua file harus sama persis. Jika ada beda, hasil baca Drizzle belum sama
// dengan Prisma. Daftar query dan fungsi `canonical` di kedua skrip harus selalu sama. Dihapus di MG-18.
import { mkdirSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { asc } from "drizzle-orm";
import { db } from "#lib/server/db.js";
import * as s from "#lib/server/schema.js";

const OUTPUT = fileURLToPath(new URL("../../backups/db-dump-drizzle.json", import.meta.url));
const byId = { id: "asc" } as const;

/** Bentuk yang bisa dibandingkan: Date menjadi teks ISO, kunci objek diurutkan. Sama dengan versi Prisma. */
function canonical(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(object)
        .sort()
        .map((key) => [key, canonical(object[key])]),
    );
  }
  return value;
}

// Isi setiap tabel apa adanya, diurutkan menurut primary key.
const tables = {
  users: await db.select().from(s.users).orderBy(asc(s.users.id)),
  admins: await db.select().from(s.admins).orderBy(asc(s.admins.id)),
  teachers: await db.select().from(s.teachers).orderBy(asc(s.teachers.id)),
  counselors: await db.select().from(s.counselors).orderBy(asc(s.counselors.id)),
  parents: await db.select().from(s.parents).orderBy(asc(s.parents.id)),
  students: await db.select().from(s.students).orderBy(asc(s.students.id)),
  academic_years: await db.select().from(s.academicYears).orderBy(asc(s.academicYears.id)),
  semesters: await db.select().from(s.semesters).orderBy(asc(s.semesters.id)),
  majors: await db.select().from(s.majors).orderBy(asc(s.majors.id)),
  classes: await db.select().from(s.classes).orderBy(asc(s.classes.id)),
  class_enrollments: await db.select().from(s.classEnrollments).orderBy(asc(s.classEnrollments.id)),
  subjects: await db.select().from(s.subjects).orderBy(asc(s.subjects.id)),
  schedules: await db.select().from(s.schedules).orderBy(asc(s.schedules.id)),
  school_locations: await db.select().from(s.schoolLocations).orderBy(asc(s.schoolLocations.id)),
  school_events: await db.select().from(s.schoolEvents).orderBy(asc(s.schoolEvents.id)),
  school_event_classes: await db
    .select()
    .from(s.schoolEventClasses)
    .orderBy(asc(s.schoolEventClasses.eventId), asc(s.schoolEventClasses.classId)),
  app_settings: await db.select().from(s.appSettings).orderBy(asc(s.appSettings.key)),
  attendance_sessions: await db.select().from(s.attendanceSessions).orderBy(asc(s.attendanceSessions.id)),
  attendance: await db.select().from(s.attendance).orderBy(asc(s.attendance.id)),
  attendance_events: await db.select().from(s.attendanceEvents).orderBy(asc(s.attendanceEvents.id)),
  leave_requests: await db.select().from(s.leaveRequests).orderBy(asc(s.leaveRequests.id)),
  counseling_notes: await db.select().from(s.counselingNotes).orderBy(asc(s.counselingNotes.id)),
  audit_logs: await db.select().from(s.auditLogs).orderBy(asc(s.auditLogs.id)),
};

// Data bersarang lewat relasi (relational query). Drizzle membacanya sebagai JSON, jadi diperiksa terpisah.
const relations = {
  users: await db.query.users.findMany({
    orderBy: byId,
    with: {
      admin: true,
      teacher: true,
      student: true,
      parent: true,
      counselor: true,
      createdLeaves: { orderBy: byId },
      reviewedLeaves: { orderBy: byId },
      auditLogs: { orderBy: byId },
    },
  }),
  students: await db.query.students.findMany({
    orderBy: byId,
    with: {
      user: true,
      parent: { with: { user: true } },
      enrollments: { orderBy: byId, with: { class: { with: { major: true } } } },
      attendances: { orderBy: byId, with: { events: { orderBy: byId } } },
      leaveRequests: { orderBy: byId },
      counselingNotes: { orderBy: byId },
    },
  }),
  academic_years: await db.query.academicYears.findMany({
    orderBy: byId,
    with: { semesters: { orderBy: byId }, classes: { orderBy: byId } },
  }),
  classes: await db.query.classes.findMany({
    orderBy: byId,
    with: {
      academicYear: true,
      major: true,
      homeroomTeacher: { with: { user: true } },
      enrollments: { orderBy: byId },
      schedules: { orderBy: byId },
      events: { orderBy: { eventId: "asc" }, with: { event: true } },
    },
  }),
  schedules: await db.query.schedules.findMany({
    orderBy: byId,
    with: {
      semester: { with: { academicYear: true } },
      class: true,
      subject: true,
      teacher: { with: { user: true } },
      sessions: { orderBy: byId },
    },
  }),
  school_events: await db.query.schoolEvents.findMany({
    orderBy: byId,
    with: { teacher: true, classes: { orderBy: { classId: "asc" }, with: { class: true } }, sessions: { orderBy: byId } },
  }),
  attendance_sessions: await db.query.attendanceSessions.findMany({
    orderBy: byId,
    with: {
      teacher: true,
      schedule: { with: { subject: true } },
      event: true,
      attendances: { orderBy: byId, with: { student: true, events: { orderBy: byId } } },
    },
  }),
  leave_requests: await db.query.leaveRequests.findMany({
    orderBy: byId,
    with: { student: true, creator: true, reviewer: true },
  }),
  counseling_notes: await db.query.counselingNotes.findMany({
    orderBy: byId,
    with: { student: true, counselor: { with: { user: true } } },
  }),
  audit_logs: await db.query.auditLogs.findMany({ orderBy: byId, with: { user: true } }),
};

mkdirSync(fileURLToPath(new URL("../../backups", import.meta.url)), { recursive: true });
writeFileSync(OUTPUT, JSON.stringify(canonical({ tables, relations }), null, 2) + "\n");
const rows = Object.values(tables).reduce((sum, list) => sum + list.length, 0);
console.log(
  `${relative(process.cwd(), OUTPUT)}: ${rows} baris dari ${Object.keys(tables).length} tabel (TZ=${process.env.TZ ?? "bawaan sistem"})`,
);
await db.$client.end();
