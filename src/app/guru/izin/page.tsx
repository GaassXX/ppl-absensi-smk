import { LeaveReviewTable, parseLeaveTab } from "@/components/attendance/leave-review-table";
import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/homeroom";
import { classLabel } from "@/lib/attendance/source";
import { reviewLeaveAsHomeroom } from "./actions";

/** MD-05: wali kelas mengonfirmasi izin/sakit siswa di kelasnya. */
export default async function HomeroomLeavePage({ searchParams }: PageProps<"/guru/izin">) {
  const { homeroomClasses } = await requireTeacher();
  const current = parseLeaveTab((await searchParams).status);

  if (homeroomClasses.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Izin / Sakit</h1>
        <p className="text-sm text-muted-foreground">
          Konfirmasi izin hanya untuk wali kelas. Anda belum ditetapkan sebagai wali kelas; hubungi Admin TU.
        </p>
      </div>
    );
  }

  const where = { type: { not: "DISPENSASI" as const }, student: { className: { in: homeroomClasses } } };
  const [leaves, pendingCount] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: { ...where, status: current },
      orderBy: current === "PENDING" ? { createdAt: "asc" } : { reviewedAt: "desc" },
      take: 200,
      include: { student: { select: { name: true, nis: true, className: true } }, reviewer: { select: { username: true } } },
    }),
    prisma.leaveRequest.count({ where: { ...where, status: "PENDING" } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Izin / Sakit</h1>
        <p className="text-sm text-muted-foreground">Pengajuan siswa kelas {classLabel(homeroomClasses)}. Anda sebagai wali kelas yang mengonfirmasi.</p>
      </div>
      <div>
        <LeaveReviewTable leaves={leaves} current={current} pendingCount={pendingCount} basePath="/guru/izin" review={reviewLeaveAsHomeroom} />
      </div>
    </div>
  );
}
