// Data halaman dispensasi (MD-06). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import { prisma } from "@/lib/prisma";
import { getClassNames } from "@/lib/queries/master-data";
import { schoolNow } from "@/lib/attendance/server";

export async function getDispensationPageData(kelas: unknown, createdBy?: number) {
  const classNames = await getClassNames();
  const className = typeof kelas === "string" && classNames.includes(kelas) ? kelas : undefined;
  const [students, dispensations] = await Promise.all([
    className
      ? prisma.student.findMany({
          where: { className, user: { isActive: true } },
          orderBy: { name: "asc" },
          select: { id: true, nis: true, name: true },
        })
      : Promise.resolve([]),
    prisma.leaveRequest.findMany({
      where: { type: "DISPENSASI", ...(createdBy && { reviewedBy: createdBy }) },
      orderBy: [{ dateFrom: "desc" }, { id: "desc" }],
      take: 100,
      include: { student: { select: { name: true, nis: true, className: true } }, reviewer: { select: { username: true } } },
    }),
  ]);
  return { classNames, className, students, dispensations, today: schoolNow().date };
}
