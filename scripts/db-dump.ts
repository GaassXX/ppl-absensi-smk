// `npm run db:dump` (MG-04 di docs/6-migrasi-sveltekit.md): membaca isi semua tabel lewat Prisma dan
// menyimpannya ke backups/db-dump-prisma.json. Pasangannya, sveltekit/scripts/db-dump.ts, membaca database
// yang sama lewat Drizzle. Kedua file harus sama persis. Jika ada beda, hasil baca Drizzle belum sama dengan
// Prisma. Daftar query dan fungsi `canonical` di kedua skrip harus selalu sama. Skrip ini dihapus di MG-18.
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const byId = { id: "asc" } as const;
const OUTPUT = "backups/db-dump-prisma.json";

/** Bentuk yang bisa dibandingkan: Date menjadi teks ISO, Decimal menjadi angka, kunci objek diurutkan. */
function canonical(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Prisma.Decimal.isDecimal(value)) return value.toNumber();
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

async function main() {
  // Isi setiap tabel apa adanya, diurutkan menurut primary key.
  const tables = {
    users: await prisma.user.findMany({ orderBy: byId }),
    admins: await prisma.admin.findMany({ orderBy: byId }),
    teachers: await prisma.teacher.findMany({ orderBy: byId }),
    counselors: await prisma.counselor.findMany({ orderBy: byId }),
    parents: await prisma.parent.findMany({ orderBy: byId }),
    students: await prisma.student.findMany({ orderBy: byId }),
    academic_years: await prisma.academicYear.findMany({ orderBy: byId }),
    semesters: await prisma.semester.findMany({ orderBy: byId }),
    majors: await prisma.major.findMany({ orderBy: byId }),
    classes: await prisma.schoolClass.findMany({ orderBy: byId }),
    class_enrollments: await prisma.classEnrollment.findMany({ orderBy: byId }),
    subjects: await prisma.subject.findMany({ orderBy: byId }),
    schedules: await prisma.schedule.findMany({ orderBy: byId }),
    school_locations: await prisma.schoolLocation.findMany({ orderBy: byId }),
    school_events: await prisma.schoolEvent.findMany({ orderBy: byId }),
    school_event_classes: await prisma.schoolEventClass.findMany({ orderBy: [{ eventId: "asc" }, { classId: "asc" }] }),
    app_settings: await prisma.appSetting.findMany({ orderBy: { key: "asc" } }),
    attendance_sessions: await prisma.attendanceSession.findMany({ orderBy: byId }),
    attendance: await prisma.attendance.findMany({ orderBy: byId }),
    attendance_events: await prisma.attendanceEvent.findMany({ orderBy: byId }),
    leave_requests: await prisma.leaveRequest.findMany({ orderBy: byId }),
    counseling_notes: await prisma.counselingNote.findMany({ orderBy: byId }),
    audit_logs: await prisma.auditLog.findMany({ orderBy: byId }),
  };

  // Data bersarang lewat relasi. Drizzle membacanya dengan cara lain (JSON), jadi diperiksa terpisah.
  const relations = {
    users: await prisma.user.findMany({
      orderBy: byId,
      include: {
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
    students: await prisma.student.findMany({
      orderBy: byId,
      include: {
        user: true,
        parent: { include: { user: true } },
        enrollments: { orderBy: byId, include: { class: { include: { major: true } } } },
        attendances: { orderBy: byId, include: { events: { orderBy: byId } } },
        leaveRequests: { orderBy: byId },
        counselingNotes: { orderBy: byId },
      },
    }),
    academic_years: await prisma.academicYear.findMany({
      orderBy: byId,
      include: { semesters: { orderBy: byId }, classes: { orderBy: byId } },
    }),
    classes: await prisma.schoolClass.findMany({
      orderBy: byId,
      include: {
        academicYear: true,
        major: true,
        homeroomTeacher: { include: { user: true } },
        enrollments: { orderBy: byId },
        schedules: { orderBy: byId },
        events: { orderBy: { eventId: "asc" }, include: { event: true } },
      },
    }),
    schedules: await prisma.schedule.findMany({
      orderBy: byId,
      include: {
        semester: { include: { academicYear: true } },
        class: true,
        subject: true,
        teacher: { include: { user: true } },
        sessions: { orderBy: byId },
      },
    }),
    school_events: await prisma.schoolEvent.findMany({
      orderBy: byId,
      include: { teacher: true, classes: { orderBy: { classId: "asc" }, include: { class: true } }, sessions: { orderBy: byId } },
    }),
    attendance_sessions: await prisma.attendanceSession.findMany({
      orderBy: byId,
      include: {
        teacher: true,
        schedule: { include: { subject: true } },
        event: true,
        attendances: { orderBy: byId, include: { student: true, events: { orderBy: byId } } },
      },
    }),
    leave_requests: await prisma.leaveRequest.findMany({
      orderBy: byId,
      include: { student: true, creator: true, reviewer: true },
    }),
    counseling_notes: await prisma.counselingNote.findMany({
      orderBy: byId,
      include: { student: true, counselor: { include: { user: true } } },
    }),
    audit_logs: await prisma.auditLog.findMany({ orderBy: byId, include: { user: true } }),
  };

  mkdirSync("backups", { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(canonical({ tables, relations }), null, 2) + "\n");
  const rows = Object.values(tables).reduce((sum, list) => sum + list.length, 0);
  console.log(`${OUTPUT}: ${rows} baris dari ${Object.keys(tables).length} tabel (TZ=${process.env.TZ ?? "bawaan sistem"})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
