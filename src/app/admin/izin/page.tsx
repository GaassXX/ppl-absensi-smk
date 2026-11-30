import { PageHeader } from "@/components/page-header";
import { LeaveReviewTable, parseLeaveTab } from "@/components/attendance/leave-review-table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { reviewLeave } from "./actions";

export default async function AdminLeavePage({ searchParams }: PageProps<"/admin/izin">) {
  await requireRole("ADMIN");
  const current = parseLeaveTab((await searchParams).status);

  // Dispensasi tidak lewat antrean ini; dikelola di menu Dispensasi.
  const where = { status: current, type: { not: "DISPENSASI" as const } };
  const [leaves, pendingCount, homerooms] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      orderBy: current === "PENDING" ? { createdAt: "asc" } : { reviewedAt: "desc" },
      take: 200,
      include: { student: { select: { name: true, nis: true, className: true } }, reviewer: { select: { username: true } } },
    }),
    prisma.leaveRequest.count({ where: { status: "PENDING", type: { not: "DISPENSASI" } } }),
    prisma.homeroom.findMany({ select: { className: true, teacher: { select: { name: true } } } }),
  ]);

  return (
    <>
      <PageHeader
        title="Izin dan Sakit"
        description="Pengajuan izin/sakit dikonfirmasi oleh wali kelas masing-masing. Admin TU tetap bisa mengonfirmasi sebagai cadangan, misalnya jika wali kelas berhalangan atau kelas belum punya wali."
      />
      <LeaveReviewTable
        leaves={leaves}
        current={current}
        pendingCount={pendingCount}
        basePath="/admin/izin"
        review={reviewLeave}
        homeroomByClass={new Map(homerooms.map((h) => [h.className, h.teacher.name]))}
      />
    </>
  );
}
