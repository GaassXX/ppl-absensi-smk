import { notFound } from "next/navigation";
import { BackLink } from "@/components/data-list";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { StudentHistory } from "@/components/attendance/student-history";
import { CounselingNotes } from "@/components/attendance/counseling-notes";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { requireTeacher } from "@/lib/homeroom";
import { getStudentReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";
import { enrolledBetween } from "@/lib/academic";

/** MD-04: riwayat satu siswa untuk wali kelasnya, termasuk catatan tindak lanjut BK (MD-10). */
export default async function HomeroomStudentPage({ params, searchParams }: PageProps<"/guru/kelas/siswa/[id]">) {
  const { homeroomClasses } = await requireTeacher();
  const id = parseId((await params).id);
  if (!id) notFound();
  const sp = await searchParams;
  const { from, to } = parsePeriod(sp.dari, sp.sampai, schoolNow().date);

  // Wali kelas hanya bisa membuka siswa yang terdaftar di kelas walinya dalam periode ini.
  const inHomeroom = await prisma.classEnrollment.count({
    where: { studentId: id, classId: { in: homeroomClasses.map((c) => c.id) }, ...enrolledBetween(from, to) },
  });
  if (!inHomeroom) notFound();
  const report = await getStudentReport(id, from, to);
  if (!report) notFound();

  const notes = await prisma.counselingNote.findMany({
    where: { studentId: id },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    include: { counselor: { select: { name: true } } },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink href={`/guru/kelas?kelas=${encodeURIComponent(report.student.className)}&dari=${from}&sampai=${to}`} label="Kelas Saya" />
        <h1 className="text-2xl font-bold">{report.student.name}</h1>
        <p className="text-sm text-muted-foreground">
          NIS {report.student.nis} · {report.student.className}
        </p>
      </div>
      <PeriodFilter from={from} to={to} />
      <StudentHistory report={report} />
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Catatan tindak lanjut BK</h2>
        <CounselingNotes notes={notes} />
      </section>
    </div>
  );
}
