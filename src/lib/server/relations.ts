// Relasi antartabel untuk relational query Drizzle (`db.query.*`, MG-04).
// Nama relasi disamakan dengan schema Prisma aplikasi lama, misalnya `students.enrollments` dan `leaveRequests.creator`,
// supaya query yang dipindah dari Prisma tetap mudah dibandingkan.
//
// `optional: false` dipakai untuk relasi yang kolom foreign key-nya NOT NULL, supaya tipenya tidak `| null`
// (sama dengan Prisma). Relasi kebalikan satu-ke-satu (misalnya `users.admin`) selalu bisa kosong.
// Relasi banyak-ke-banyak yang dibuat `drizzle-kit pull` (misalnya `classes.students` lewat riwayat kelas)
// sengaja tidak ditulis, karena tidak ada di Prisma.
import { defineRelations } from "drizzle-orm";
import * as schema from "./schema.js";

export const relations = defineRelations(schema, (r) => ({
  // ---------- Akun dan profil ----------
  users: {
    admin: r.one.admins(),
    teacher: r.one.teachers(),
    student: r.one.students(),
    parent: r.one.parents(),
    counselor: r.one.counselors(),
    createdLeaves: r.many.leaveRequests({ alias: "leave_created_by" }),
    reviewedLeaves: r.many.leaveRequests({ alias: "leave_reviewed_by" }),
    auditLogs: r.many.auditLogs(),
    loginSessions: r.many.loginSessions(),
  },
  loginSessions: {
    user: r.one.users({ from: r.loginSessions.userId, to: r.users.id, optional: false }),
  },
  admins: {
    user: r.one.users({ from: r.admins.userId, to: r.users.id, optional: false }),
  },
  teachers: {
    user: r.one.users({ from: r.teachers.userId, to: r.users.id, optional: false }),
    schedules: r.many.schedules(),
    sessions: r.many.attendanceSessions(),
    /** Kelas yang diwalikan guru ini (semua tahun ajaran). */
    homeroomClasses: r.many.classes(),
    events: r.many.schoolEvents(),
    leaveConcerns: r.many.leaveConcerns(),
  },
  counselors: {
    user: r.one.users({ from: r.counselors.userId, to: r.users.id, optional: false }),
    notes: r.many.counselingNotes(),
  },
  parents: {
    user: r.one.users({ from: r.parents.userId, to: r.users.id, optional: false }),
    students: r.many.students(),
  },
  students: {
    user: r.one.users({ from: r.students.userId, to: r.users.id, optional: false }),
    parent: r.one.parents({ from: r.students.parentId, to: r.parents.id }),
    /** Riwayat kelas. Kelas siswa pada suatu tanggal = riwayat yang rentangnya memuat tanggal itu. */
    enrollments: r.many.classEnrollments(),
    attendances: r.many.attendance(),
    leaveRequests: r.many.leaveRequests(),
    counselingNotes: r.many.counselingNotes(),
  },

  // ---------- Data master sekolah ----------
  academicYears: {
    semesters: r.many.semesters(),
    classes: r.many.classes(),
  },
  semesters: {
    academicYear: r.one.academicYears({ from: r.semesters.academicYearId, to: r.academicYears.id, optional: false }),
    schedules: r.many.schedules(),
  },
  majors: {
    classes: r.many.classes(),
  },
  classes: {
    academicYear: r.one.academicYears({ from: r.classes.academicYearId, to: r.academicYears.id, optional: false }),
    major: r.one.majors({ from: r.classes.majorId, to: r.majors.id, optional: false }),
    homeroomTeacher: r.one.teachers({ from: r.classes.homeroomTeacherId, to: r.teachers.id }),
    enrollments: r.many.classEnrollments(),
    schedules: r.many.schedules(),
    events: r.many.schoolEventClasses(),
  },
  classEnrollments: {
    student: r.one.students({ from: r.classEnrollments.studentId, to: r.students.id, optional: false }),
    class: r.one.classes({ from: r.classEnrollments.classId, to: r.classes.id, optional: false }),
  },
  subjects: {
    schedules: r.many.schedules(),
  },

  // ---------- Jadwal dan lokasi ----------
  schedules: {
    semester: r.one.semesters({ from: r.schedules.semesterId, to: r.semesters.id, optional: false }),
    class: r.one.classes({ from: r.schedules.classId, to: r.classes.id, optional: false }),
    subject: r.one.subjects({ from: r.schedules.subjectId, to: r.subjects.id, optional: false }),
    teacher: r.one.teachers({ from: r.schedules.teacherId, to: r.teachers.id, optional: false }),
    sessions: r.many.attendanceSessions(),
  },
  schoolEvents: {
    teacher: r.one.teachers({ from: r.schoolEvents.teacherId, to: r.teachers.id }),
    /** Kelas yang terdampak. Kosong = semua kelas di tahun ajaran tanggal kegiatan. */
    classes: r.many.schoolEventClasses(),
    sessions: r.many.attendanceSessions(),
  },
  schoolEventClasses: {
    event: r.one.schoolEvents({ from: r.schoolEventClasses.eventId, to: r.schoolEvents.id, optional: false }),
    class: r.one.classes({ from: r.schoolEventClasses.classId, to: r.classes.id, optional: false }),
  },

  // ---------- Absensi ----------
  attendanceSessions: {
    teacher: r.one.teachers({ from: r.attendanceSessions.teacherId, to: r.teachers.id, optional: false }),
    schedule: r.one.schedules({ from: r.attendanceSessions.scheduleId, to: r.schedules.id }),
    event: r.one.schoolEvents({ from: r.attendanceSessions.eventId, to: r.schoolEvents.id }),
    /** D-28: kelas absen harian. */
    dailyClass: r.one.classes({ from: r.attendanceSessions.classId, to: r.classes.id }),
    attendances: r.many.attendance(),
  },
  attendance: {
    session: r.one.attendanceSessions({ from: r.attendance.sessionId, to: r.attendanceSessions.id, optional: false }),
    student: r.one.students({ from: r.attendance.studentId, to: r.students.id, optional: false }),
    events: r.many.attendanceEvents(),
  },
  attendanceEvents: {
    attendance: r.one.attendance({ from: r.attendanceEvents.attendanceId, to: r.attendance.id, optional: false }),
  },

  // ---------- Izin/sakit/dispensasi, BK, dan audit ----------
  leaveRequests: {
    student: r.one.students({ from: r.leaveRequests.studentId, to: r.students.id, optional: false }),
    creator: r.one.users({ from: r.leaveRequests.createdBy, to: r.users.id, optional: false, alias: "leave_created_by" }),
    reviewer: r.one.users({ from: r.leaveRequests.reviewedBy, to: r.users.id, alias: "leave_reviewed_by" }),
    /** I4-16: lampiran surat, paling banyak satu. */
    attachment: r.one.leaveAttachments({ from: r.leaveRequests.id, to: r.leaveAttachments.leaveRequestId }),
    /** Catatan "izin tidak jelas" dari guru mapel (D-25). */
    concerns: r.many.leaveConcerns(),
  },
  leaveConcerns: {
    leaveRequest: r.one.leaveRequests({ from: r.leaveConcerns.leaveRequestId, to: r.leaveRequests.id, optional: false }),
    teacher: r.one.teachers({ from: r.leaveConcerns.teacherId, to: r.teachers.id, optional: false }),
  },
  leaveAttachments: {
    leaveRequest: r.one.leaveRequests({
      from: r.leaveAttachments.leaveRequestId,
      to: r.leaveRequests.id,
      optional: false,
    }),
  },
  counselingNotes: {
    student: r.one.students({ from: r.counselingNotes.studentId, to: r.students.id, optional: false }),
    counselor: r.one.counselors({ from: r.counselingNotes.counselorId, to: r.counselors.id, optional: false }),
  },
  auditLogs: {
    user: r.one.users({ from: r.auditLogs.userId, to: r.users.id }),
  },
}));
