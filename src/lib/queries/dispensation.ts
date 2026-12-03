// Data halaman dispensasi (MD-06, PU-15). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { enrolledOn, enrollmentCovers, isoDate } from "@/lib/academic";
import { getClasses } from "@/lib/queries/academic";
import { schoolNow } from "@/lib/attendance/server";
import { USER_NAME_SELECT, userDisplayName } from "@/lib/user-name";

const LIST_LIMIT = 100;

/** Dispensasi terbaru beserta nama pembuatnya (D-01: pembuat bisa guru mana pun). */
async function findDispensations(where: Prisma.LeaveRequestWhereInput) {
  const rows = await prisma.leaveRequest.findMany({
    where: { type: "DISPENSASI", ...where },
    orderBy: [{ dateFrom: "desc" }, { id: "desc" }],
    take: LIST_LIMIT,
    include: {
      student: {
        select: {
          name: true,
          nis: true,
          enrollments: { select: { joinedAt: true, leftAt: true, class: { select: { name: true } } } },
        },
      },
      creator: { select: USER_NAME_SELECT },
    },
  });
  // Kelas yang ditampilkan adalah kelas siswa pada tanggal dispensasi.
  return rows.map(({ creator, student: { enrollments, ...student }, ...d }) => {
    const date = isoDate(d.dateFrom);
    const className = enrollments.find((e) => enrollmentCovers(e, date))?.class.name ?? "-";
    return { ...d, student: { ...student, className }, createdByName: userDisplayName(creator) };
  });
}

export type DispensationRow = Awaited<ReturnType<typeof findDispensations>>[number];

/**
 * - `createdBy`: hanya dispensasi buatan pengguna ini (halaman guru). Kosong = semua (Admin TU).
 * - `homeroomClasses`: kelas wali pengguna. Wali kelas melihat semua dispensasi siswa kelasnya,
 *   termasuk buatan guru lain, beserta nama pembuatnya (PU-15).
 */
export async function getDispensationPageData(
  kelas: unknown,
  { createdBy, homeroomClasses = [] }: { createdBy?: number; homeroomClasses?: { id: number }[] } = {},
) {
  const today = schoolNow().date;
  const classes = await getClasses();
  const selected = typeof kelas === "string" ? classes.find((c) => c.name === kelas) : undefined;
  const [students, dispensations, classDispensations] = await Promise.all([
    selected
      ? prisma.student.findMany({
          where: { status: "AKTIF", user: { isActive: true }, enrollments: { some: { classId: selected.id, ...enrolledOn(today) } } },
          orderBy: { name: "asc" },
          select: { id: true, nis: true, name: true },
        })
      : Promise.resolve([]),
    findDispensations(createdBy ? { createdBy } : {}),
    homeroomClasses.length
      ? findDispensations({
          student: { enrollments: { some: { classId: { in: homeroomClasses.map((c) => c.id) }, ...enrolledOn(today) } } },
        })
      : Promise.resolve(null),
  ]);
  return {
    classNames: classes.map((c) => c.name),
    className: selected?.name,
    students,
    dispensations,
    classDispensations,
    today,
  };
}
