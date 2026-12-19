// Nilai ke-12 enum database sebagai konstanta TypeScript biasa (pengganti `@/generated/prisma/enums`).
// Dipakai skema Drizzle (`pgEnum` di #lib/server/schema.ts) dan kode tampilan, jadi aman diimpor dari browser.
// Urutan nilai menjadi urutan tipe enum di database. Mengubah atau menambah nilai butuh migrasi baru (`bun run db:generate`).
//
// Bentuknya sama dengan enum Prisma: `Role.ADMIN` bernilai "ADMIN", dan `Role` juga nama tipenya.

function defineEnum<const T extends readonly [string, ...string[]]>(values: T) {
  return Object.freeze(Object.fromEntries(values.map((v) => [v, v]))) as { readonly [K in T[number]]: K };
}

export const ROLE_VALUES = ["ADMIN", "TEACHER", "STUDENT", "PARENT", "COUNSELOR"] as const;
/** Peran pengguna. COUNSELOR = Guru BK. */
export const Role = defineEnum(ROLE_VALUES);
export type Role = (typeof ROLE_VALUES)[number];

export const SESSION_STATUS_VALUES = ["ACTIVE", "CLOSED"] as const;
export const SessionStatus = defineEnum(SESSION_STATUS_VALUES);
export type SessionStatus = (typeof SESSION_STATUS_VALUES)[number];

export const ATTENDANCE_STATUS_VALUES = ["HADIR", "TERLAMBAT"] as const;
export const AttendanceStatus = defineEnum(ATTENDANCE_STATUS_VALUES);
export type AttendanceStatus = (typeof ATTENDANCE_STATUS_VALUES)[number];

export const ATTENDANCE_METHOD_VALUES = ["QR", "MANUAL"] as const;
/** Cara kehadiran dicatat: scan QR oleh siswa, atau ditandai guru saat QR bermasalah. */
export const AttendanceMethod = defineEnum(ATTENDANCE_METHOD_VALUES);
export type AttendanceMethod = (typeof ATTENDANCE_METHOD_VALUES)[number];

export const EVENT_TYPE_VALUES = ["CHECK_IN", "CHECK_OUT"] as const;
export const EventType = defineEnum(EVENT_TYPE_VALUES);
export type EventType = (typeof EVENT_TYPE_VALUES)[number];

export const LEAVE_TYPE_VALUES = ["IZIN", "SAKIT", "DISPENSASI", "PKL"] as const;
/**
 * DISPENSASI: dibuat wali kelas/Admin TU untuk siswa yang mengikuti kegiatan sekolah. Langsung disetujui.
 * PKL (D-27): dibuat Admin TU untuk siswa yang sedang praktik kerja lapangan. Langsung disetujui, dan tidak dihitung
 * hadir maupun tidak hadir.
 */
export const LeaveType = defineEnum(LEAVE_TYPE_VALUES);
export type LeaveType = (typeof LEAVE_TYPE_VALUES)[number];

export const LEAVE_STATUS_VALUES = ["PENDING", "APPROVED", "REJECTED"] as const;
export const LeaveStatus = defineEnum(LEAVE_STATUS_VALUES);
export type LeaveStatus = (typeof LEAVE_STATUS_VALUES)[number];

export const SCHOOL_EVENT_TYPE_VALUES = ["LIBUR", "KEGIATAN"] as const;
/** LIBUR: tanpa KBM dan tanpa absensi. KEGIATAN: acara sekolah, bisa dengan sesi kegiatan. */
export const SchoolEventType = defineEnum(SCHOOL_EVENT_TYPE_VALUES);
export type SchoolEventType = (typeof SCHOOL_EVENT_TYPE_VALUES)[number];

export const COUNSELING_STATUS_VALUES = ["DIPROSES", "SELESAI"] as const;
export const CounselingStatus = defineEnum(COUNSELING_STATUS_VALUES);
export type CounselingStatus = (typeof COUNSELING_STATUS_VALUES)[number];

export const STUDENT_STATUS_VALUES = ["AKTIF", "LULUS", "PINDAH", "KELUAR"] as const;
/** Status siswa di sekolah. Berbeda dari users.is_active, yang hanya mengatur boleh tidaknya login. */
export const StudentStatus = defineEnum(STUDENT_STATUS_VALUES);
export type StudentStatus = (typeof STUDENT_STATUS_VALUES)[number];

export const GENDER_VALUES = ["L", "P"] as const;
export const Gender = defineEnum(GENDER_VALUES);
export type Gender = (typeof GENDER_VALUES)[number];

export const SUBJECT_GROUP_VALUES = ["UMUM", "KEJURUAN"] as const;
export const SubjectGroup = defineEnum(SUBJECT_GROUP_VALUES);
export type SubjectGroup = (typeof SUBJECT_GROUP_VALUES)[number];
