// MD-04: riwayat satu siswa untuk wali kelasnya, termasuk catatan tindak lanjut BK (MD-10, MG-14), dari
// src/app/guru/kelas/siswa/[id]/page.tsx.
import { enrolledBetween } from "#lib/academic.js";
import { studentHistoryView } from "#lib/server/attendance/history.js";
import { getStudentReport, parsePeriod } from "#lib/server/attendance/report.js";
import { db } from "#lib/server/db.js";
import { requireTeacher } from "#lib/server/homeroom.js";
import { found, requireId } from "#lib/server/params.js";
import { schoolNow } from "#lib/server/school-time.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const { homeroomClasses } = await requireTeacher(locals);
  const id = requireId(params.id);
  const { from, to } = parsePeriod(url.searchParams.get("dari"), url.searchParams.get("sampai"), schoolNow().date);

  // Wali kelas hanya bisa membuka siswa yang terdaftar di kelas walinya dalam periode ini. Prisma menghitung
  // jumlahnya (`count`); di sini cukup dicek ada atau tidak.
  found(
    await db.query.classEnrollments.findFirst({
      where: { studentId: id, classId: { in: homeroomClasses.map((c) => c.id) }, ...enrolledBetween(from, to) },
      columns: { id: true },
    }),
  );
  const report = found(await getStudentReport(id, from, to));

  const notes = await db.query.counselingNotes.findMany({
    where: { studentId: id },
    orderBy: { date: "desc", id: "desc" },
    columns: { id: true, date: true, note: true, status: true },
    with: { counselor: { columns: { name: true } } },
  });

  return {
    student: { name: report.student.name, nis: report.student.nis, className: report.student.className },
    from,
    to,
    history: studentHistoryView(report),
    notes,
  };
};
