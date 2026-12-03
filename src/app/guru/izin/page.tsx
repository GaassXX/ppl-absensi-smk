import { LeaveReviewTable, parseLeaveTab } from "@/components/attendance/leave-review-table";
import { requireTeacher } from "@/lib/homeroom";
import { getLeaveQueue, studentInClassesToday } from "@/lib/queries/leave";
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

  const { leaves, pendingCount } = await getLeaveQueue(studentInClassesToday(homeroomClasses.map((c) => c.id)), current);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Izin / Sakit</h1>
        <p className="text-sm text-muted-foreground">Pengajuan siswa kelas {homeroomClasses.map((c) => c.name).join(", ")}. Anda sebagai wali kelas yang mengonfirmasi.</p>
      </div>
      <div>
        <LeaveReviewTable leaves={leaves} current={current} pendingCount={pendingCount} basePath="/guru/izin" review={reviewLeaveAsHomeroom} />
      </div>
    </div>
  );
}
