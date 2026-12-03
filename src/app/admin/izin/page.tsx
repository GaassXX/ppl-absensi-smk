import { PageHeader } from "@/components/page-header";
import { LeaveReviewTable, parseLeaveTab } from "@/components/attendance/leave-review-table";
import { requireRole } from "@/lib/dal";
import { getLeaveQueue } from "@/lib/queries/leave";
import { reviewLeave } from "./actions";

export default async function AdminLeavePage({ searchParams }: PageProps<"/admin/izin">) {
  await requireRole("ADMIN");
  const current = parseLeaveTab((await searchParams).status);
  const { leaves, pendingCount } = await getLeaveQueue({}, current);

  return (
    <>
      <PageHeader
        title="Izin dan Sakit"
        description="Pengajuan izin/sakit dikonfirmasi oleh wali kelas masing-masing. Admin TU tetap bisa mengonfirmasi sebagai cadangan, misalnya jika wali kelas berhalangan atau kelas belum punya wali."
      />
      <LeaveReviewTable leaves={leaves} current={current} pendingCount={pendingCount} basePath="/admin/izin" review={reviewLeave} showHomeroom />
    </>
  );
}
