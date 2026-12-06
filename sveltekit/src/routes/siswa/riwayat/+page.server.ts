// Riwayat kehadiran siswa per bulan (MG-15), dari src/app/siswa/riwayat/page.tsx. PU-09: ringkasannya dihitung per
// sesi lewat getStudentReport, sama dengan halaman orang tua, wali kelas, Guru BK, dan laporan admin.
import { studentHistoryView } from "#lib/server/attendance/history.js";
import { addDays, getStudentReport } from "#lib/server/attendance/report.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { found } from "#lib/server/params.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { PageServerLoad } from "./$types";

/** Daftar 6 bulan terakhir dalam format "YYYY-MM". */
function recentMonths(today: string) {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7));
}

const monthLabel = (ym: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireRole(locals, "STUDENT");
  const months = recentMonths(schoolNow().date);
  const bulan = url.searchParams.get("bulan");
  const month = bulan !== null && months.includes(bulan) ? bulan : months[0];

  const [y, m] = month.split("-").map(Number);
  const nextMonth = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  // Aplikasi lama memakai `findUniqueOrThrow`; seperti beranda siswa (MG-13), di sini menjadi 404.
  const student = found(await db.query.students.findFirst({ where: { userId: user.id }, columns: { id: true } }));
  const report = found(await getStudentReport(student.id, `${month}-01`, addDays(nextMonth, -1)));

  return {
    months: months.map((ym) => ({ value: ym, label: monthLabel(ym) })),
    month,
    monthText: monthLabel(month),
    history: studentHistoryView(report),
  };
};
