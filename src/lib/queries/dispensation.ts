// Data halaman dispensasi (MD-06, PU-15). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getClassNames } from "@/lib/queries/master-data";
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
      student: { select: { name: true, nis: true, className: true } },
      reviewer: { select: USER_NAME_SELECT },
    },
  });
  return rows.map(({ reviewer, ...d }) => ({ ...d, createdByName: reviewer ? userDisplayName(reviewer) : null }));
}

export type DispensationRow = Awaited<ReturnType<typeof findDispensations>>[number];

/**
 * - `createdBy`: hanya dispensasi buatan pengguna ini (halaman guru). Kosong = semua (Admin TU).
 * - `homeroomClasses`: kelas wali pengguna. Wali kelas melihat semua dispensasi siswa kelasnya,
 *   termasuk buatan guru lain, beserta nama pembuatnya (PU-15).
 */
export async function getDispensationPageData(
  kelas: unknown,
  { createdBy, homeroomClasses = [] }: { createdBy?: number; homeroomClasses?: string[] } = {},
) {
  const classNames = await getClassNames();
  const className = typeof kelas === "string" && classNames.includes(kelas) ? kelas : undefined;
  const [students, dispensations, classDispensations] = await Promise.all([
    className
      ? prisma.student.findMany({
          where: { className, user: { isActive: true } },
          orderBy: { name: "asc" },
          select: { id: true, nis: true, name: true },
        })
      : Promise.resolve([]),
    findDispensations(createdBy ? { reviewedBy: createdBy } : {}),
    homeroomClasses.length ? findDispensations({ student: { className: { in: homeroomClasses } } }) : Promise.resolve(null),
  ]);
  return { classNames, className, students, dispensations, classDispensations, today: schoolNow().date };
}
