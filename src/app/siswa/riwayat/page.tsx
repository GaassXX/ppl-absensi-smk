import { StudentHistory } from "@/components/attendance/student-history";
import { buttonVariants } from "@/components/ui/button";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { selectClassName } from "@/lib/styles";
import { schoolNow } from "@/lib/attendance/server";
import { addDays, getStudentReport } from "@/lib/attendance/report";

/** Daftar 6 bulan terakhir dalam format "YYYY-MM". */
function recentMonths(today: string) {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    return d.toISOString().slice(0, 7);
  });
}

const monthLabel = (ym: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));

/**
 * Riwayat kehadiran siswa per bulan. PU-09: ringkasannya dihitung per sesi lewat getStudentReport,
 * sama dengan halaman orang tua, wali kelas, Guru BK, dan laporan admin.
 */
export default async function StudentHistoryPage({ searchParams }: PageProps<"/siswa/riwayat">) {
  const user = await requireRole("STUDENT");
  const months = recentMonths(schoolNow().date);
  const { bulan } = await searchParams;
  const month = typeof bulan === "string" && months.includes(bulan) ? bulan : months[0];

  const [y, m] = month.split("-").map(Number);
  const nextMonth = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: user.id }, select: { id: true } });
  const report = (await getStudentReport(student.id, `${month}-01`, addDays(nextMonth, -1)))!;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Riwayat kehadiran</h1>
      <form method="get" className="flex gap-2">
        <select name="bulan" defaultValue={month} aria-label="Bulan" className={selectClassName}>
          {months.map((ym) => (
            <option key={ym} value={ym}>
              {monthLabel(ym)}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Tampilkan
        </button>
      </form>
      <p className="text-sm text-muted-foreground">
        Angka dihitung per pelajaran (sesi absensi) di bulan {monthLabel(month)}, sama dengan yang dilihat orang tua dan wali kelas.
      </p>
      <StudentHistory report={report} />
    </div>
  );
}
