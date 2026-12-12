// Antrean konfirmasi izin/sakit (MD-05) untuk Admin TU dan wali kelas (MG-14), dari src/lib/queries/leave.ts.
// Pemanggil wajib sudah memanggil requireRole.
import { and, EmptyFilter, eq, exists, inArray, type SQL } from "drizzle-orm";
import { enrolledOn } from "#lib/academic.js";
import { config } from "#lib/server/config.js";
import type { LeaveStatus } from "#lib/enums.js";
import { formatDate } from "#lib/time.js";
import { userDisplayName } from "#lib/user-name.js";
import { db } from "../db.js";
import { classEnrollments, leaveRequests } from "../schema.js";
import { schoolNow } from "../school-time.js";
import { USER_NAME_WITH } from "../user-name.js";
import { enrollmentCoversSql } from "./academic.js";

const LIST_LIMIT = 200;

/**
 * Izin/sakit dengan status tertentu, milik siswa yang pada `date` terdaftar di salah satu kelas `classIds`
 * (`null` = semua siswa). Dispensasi dan PKL tidak lewat antrean ini; dikelola di menunya sendiri.
 *
 * Prisma memakai objek `where` yang sama untuk daftar dan jumlahnya. Di Drizzle filternya ditulis sekali sebagai
 * SQL, lalu dipakai `findMany` (lewat `RAW`) dan `db.$count` (pola MG-12). Filter relasi Prisma
 * `student: { enrollments: { some: ... } }` menjadi `exists` langsung ke riwayat kelas.
 */
function queueWhere(t: typeof leaveRequests, classIds: number[] | null, status: LeaveStatus, date: string): SQL | undefined {
  return and(
    inArray(t.type, ["IZIN", "SAKIT"]),
    eq(t.status, status),
    classIds
      ? exists(
          db
            .select({ id: classEnrollments.id })
            .from(classEnrollments)
            .where(
              and(
                eq(classEnrollments.studentId, t.studentId),
                inArray(classEnrollments.classId, classIds),
                enrollmentCoversSql(date),
              ),
            ),
        )
      : undefined,
  );
}

/** Jumlah izin/sakit yang menunggu konfirmasi untuk siswa kelas `classIds` (`null` = semua). */
export function countPendingLeaves(classIds: number[] | null) {
  return db.$count(leaveRequests, queueWhere(leaveRequests, classIds, "PENDING", schoolNow().date));
}

/**
 * Pengajuan izin/sakit dengan status tertentu, beserta kelas siswa hari ini dan wali kelasnya.
 * Izin dikonfirmasi wali kelas dari kelas siswa saat ini, jadi kelas yang ditampilkan juga kelas saat ini.
 */
export async function getLeaveQueue(classIds: number[] | null, status: LeaveStatus) {
  const today = schoolNow().date;
  const [rows, pendingCount] = await Promise.all([
    db.query.leaveRequests.findMany({
      where: { RAW: (t) => queueWhere(t, classIds, status, today) ?? EmptyFilter },
      orderBy: status === "PENDING" ? { createdAt: "asc" } : { reviewedAt: "desc" },
      limit: LIST_LIMIT,
      with: {
        student: {
          columns: { name: true, nis: true },
          with: {
            enrollments: {
              where: enrolledOn(today),
              columns: {},
              with: { class: { columns: { name: true }, with: { homeroomTeacher: { columns: { name: true } } } } },
            },
          },
        },
        reviewer: { columns: { username: true }, with: USER_NAME_WITH },
        // I4-16: lampiran surat, dilihat wali kelas sebelum mengonfirmasi.
        attachment: { columns: { id: true, mimeType: true, deletedAt: true } },
        // D-25: catatan "izin tidak jelas" dari guru mapel, bahan pertimbangan wali kelas.
        concerns: {
          columns: { teacherId: true, note: true },
          with: { teacher: { columns: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    countPendingLeaves(classIds),
  ]);
  const leaves = rows.map(({ student: { enrollments, ...student }, reviewer, concerns, ...leave }) => {
    const cls = enrollments[0]?.class;
    return {
      ...leave,
      student: { ...student, className: cls?.name ?? null, homeroomName: cls?.homeroomTeacher?.name ?? null },
      reviewerName: reviewer ? userDisplayName(reviewer) : null,
      concerns: concerns.map((c) => ({ teacherId: c.teacherId, teacherName: c.teacher.name, note: c.note })),
      // Diformat di server dengan zona waktu sekolah; #lib/server/config.js tidak bisa dipakai di browser.
      createdText: formatDate(leave.createdAt, config.timezone, { weekday: undefined, month: "short", year: undefined }),
    };
  });
  return { leaves, pendingCount };
}

export type LeaveQueueRow = Awaited<ReturnType<typeof getLeaveQueue>>["leaves"][number];
