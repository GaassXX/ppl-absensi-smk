// Antrean konfirmasi izin/sakit (MD-05) untuk Admin TU dan wali kelas. Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { LeaveStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { enrolledOn } from "@/lib/academic";
import { schoolNow } from "@/lib/attendance/server";
import { USER_NAME_SELECT, userDisplayName } from "@/lib/user-name";

const LIST_LIMIT = 200;

/**
 * Pengajuan izin/sakit dengan status tertentu, beserta kelas siswa hari ini dan wali kelasnya.
 * Izin dikonfirmasi wali kelas dari kelas siswa saat ini, jadi kelas yang ditampilkan juga kelas saat ini.
 * Dispensasi tidak lewat antrean ini; dikelola di menu Dispensasi.
 */
export async function getLeaveQueue(where: Prisma.LeaveRequestWhereInput, status: LeaveStatus) {
  const today = schoolNow().date;
  const base: Prisma.LeaveRequestWhereInput = { ...where, type: { not: "DISPENSASI" } };
  const [rows, pendingCount] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: { ...base, status },
      orderBy: status === "PENDING" ? { createdAt: "asc" } : { reviewedAt: "desc" },
      take: LIST_LIMIT,
      include: {
        student: {
          select: {
            name: true,
            nis: true,
            enrollments: {
              where: enrolledOn(today),
              select: { class: { select: { name: true, homeroomTeacher: { select: { name: true } } } } },
            },
          },
        },
        reviewer: { select: USER_NAME_SELECT },
      },
    }),
    prisma.leaveRequest.count({ where: { ...base, status: "PENDING" } }),
  ]);
  const leaves = rows.map(({ student: { enrollments, ...student }, reviewer, ...leave }) => {
    const cls = enrollments[0]?.class;
    return {
      ...leave,
      student: { ...student, className: cls?.name ?? null, homeroomName: cls?.homeroomTeacher?.name ?? null },
      reviewerName: reviewer ? userDisplayName(reviewer) : null,
    };
  });
  return { leaves, pendingCount };
}

/** Syarat Prisma: siswa yang hari ini terdaftar di salah satu kelas tersebut. */
export function studentInClassesToday(classIds: number[]): Prisma.LeaveRequestWhereInput {
  return { student: { enrollments: { some: { classId: { in: classIds }, ...enrolledOn(schoolNow().date) } } } };
}
