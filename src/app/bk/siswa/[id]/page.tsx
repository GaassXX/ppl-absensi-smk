import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { PeriodFilter } from "@/components/attendance/period-filter";
import { StudentHistory } from "@/components/attendance/student-history";
import { CounselingNotes } from "@/components/attendance/counseling-notes";
import { ActionForm } from "@/components/form/action-form";
import { SelectField, TextAreaField, TextField } from "@/components/form/fields";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/params";
import { getHomeroomTeacher } from "@/lib/homeroom";
import { getStudentClassOn } from "@/lib/queries/academic";
import { getStudentReport, parsePeriod } from "@/lib/attendance/report";
import { schoolNow } from "@/lib/attendance/server";
import { createCounselingNote, setCounselingNoteStatus } from "../../actions";

export default async function CounselorStudentPage({ params, searchParams }: PageProps<"/bk/siswa/[id]">) {
  await requireRole("COUNSELOR");
  const id = parseId((await params).id);
  if (!id) notFound();
  const sp = await searchParams;
  const today = schoolNow().date;
  const { from, to } = parsePeriod(sp.dari, sp.sampai, today);

  const report = await getStudentReport(id, from, to);
  if (!report) notFound();
  const currentClass = await getStudentClassOn(id, today);
  const [notes, homeroom, parent] = await Promise.all([
    prisma.counselingNote.findMany({
      where: { studentId: id },
      orderBy: [{ date: "desc" }, { id: "desc" }],
      include: { counselor: { select: { name: true } } },
    }),
    currentClass ? getHomeroomTeacher(currentClass.id) : null,
    prisma.student.findUnique({ where: { id }, select: { parent: { select: { name: true } } } }),
  ]);

  return (
    <>
      <BackLink href="/bk" label="Perlu perhatian" />
      <PageHeader
        title={report.student.name}
        description={`NIS ${report.student.nis} · ${currentClass?.name ?? "tidak terdaftar di kelas"} · wali kelas: ${homeroom?.name ?? "belum diatur"} · orang tua: ${parent?.parent?.name ?? "belum terhubung"}`}
      />
      <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-4">
          <PeriodFilter from={from} to={to} />
          <StudentHistory report={report} />
        </div>
        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Catatan tindak lanjut</h2>
            <p className="text-sm text-muted-foreground">Hanya terlihat oleh Guru BK dan wali kelas siswa ini.</p>
            <ActionForm action={createCounselingNote.bind(null, id)} submitLabel="Simpan catatan" className="surface flex flex-col gap-4 p-4">
              <TextField name="date" label="Tanggal" type="date" defaultValue={today} max={today} required />
              <TextAreaField name="note" label="Catatan" rows={4} maxLength={2000} placeholder="Contoh: Pemanggilan siswa, alasan sering alpa karena membantu orang tua." />
              <SelectField
                name="status"
                label="Status"
                defaultValue="DIPROSES"
                options={[
                  { value: "DIPROSES", label: "Dalam proses" },
                  { value: "SELESAI", label: "Selesai" },
                ]}
              />
            </ActionForm>
          </section>
          <CounselingNotes notes={notes} setStatus={setCounselingNoteStatus} />
        </aside>
      </div>
    </>
  );
}
