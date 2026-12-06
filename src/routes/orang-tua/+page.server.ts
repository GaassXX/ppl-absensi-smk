// FR-14: orang tua memantau riwayat kehadiran anaknya sendiri (MG-15), dari src/app/orang-tua/page.tsx.
import { studentHistoryView } from "#lib/server/attendance/history.js";
import { getStudentReport, parsePeriod } from "#lib/server/attendance/report.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { found } from "#lib/server/params.js";
import { getStudentClassOn } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireRole(locals, "PARENT");
  const children = await db.query.students.findMany({
    where: { parent: { userId: user.id } },
    orderBy: { name: "asc" },
    columns: { id: true, name: true },
  });
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), schoolNow().date);
  if (children.length === 0) return { from, to, children, child: null };

  // Hanya anak yang terhubung ke akun ini yang boleh dibuka (skenario uji no. 12).
  const anak = url.searchParams.get("anak");
  const requested = anak !== null ? Number(anak) : children[0].id;
  const child = found(children.find((c) => c.id === requested));

  const [report, currentClass] = await Promise.all([getStudentReport(child.id, from, to), getStudentClassOn(child.id)]);
  return {
    from,
    to,
    children,
    child: {
      ...child,
      classText: currentClass ? `Kelas ${currentClass.name}` : "Tidak terdaftar di kelas",
      history: studentHistoryView(found(report)),
    },
  };
};
