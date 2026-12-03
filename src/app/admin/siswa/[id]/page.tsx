import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/data-list";
import { AccountStatusCard } from "@/components/account-status-card";
import { ConfirmActionButton } from "@/components/form/confirm-button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { getParentOptions } from "@/lib/queries/master-data";
import { parseId } from "@/lib/params";
import { enrollmentCovers, formatDay, isoDate } from "@/lib/academic";
import { schoolNow } from "@/lib/attendance/server";
import { STUDENT_STATUS_LABEL } from "@/lib/validation/master-data";
import { exitStudent, moveStudentClass, reactivateStudent, updateStudent } from "../actions";
import { ExitForm, MoveClassForm } from "../enrollment-forms";
import { getClassChoices } from "../form-data";
import { StudentForm } from "../student-form";

export default async function EditStudentPage({ params }: PageProps<"/admin/siswa/[id]">) {
  await requireRole("ADMIN");
  const id = parseId((await params).id);
  if (!id) notFound();

  const [student, parentOptions, classGroups] = await Promise.all([
    prisma.student.findUnique({
      where: { id },
      select: {
        nis: true,
        nisn: true,
        name: true,
        gender: true,
        entryYear: true,
        status: true,
        parentId: true,
        user: { select: { id: true, username: true, isActive: true } },
        enrollments: {
          orderBy: { joinedAt: "desc" },
          select: { id: true, joinedAt: true, leftAt: true, class: { select: { name: true, academicYear: { select: { name: true } } } } },
        },
      },
    }),
    getParentOptions(),
    getClassChoices(),
  ]);
  if (!student) notFound();

  const today = schoolNow().date;
  const current = student.enrollments.find((e) => enrollmentCovers(e, today));
  const upcoming = student.enrollments.filter((e) => isoDate(e.joinedAt) > today);
  const active = student.status === "AKTIF";
  const classText = current ? current.class.name : active ? "belum terdaftar di kelas" : STUDENT_STATUS_LABEL[student.status];

  return (
    <>
      <BackLink href={current ? `/admin/siswa?kelas=${encodeURIComponent(current.class.name)}` : "/admin/siswa"} label="Data siswa" />
      <PageHeader
        title={student.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            NIS {student.nis}
            {student.nisn && ` · NISN ${student.nisn}`} · {classText}
            {!active && <Badge variant="outline">{STUDENT_STATUS_LABEL[student.status]}</Badge>}
          </span>
        }
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,36rem)_1fr]">
        <div className="flex flex-col gap-6">
          <StudentForm
            action={updateStudent.bind(null, id)}
            student={student}
            parentOptions={parentOptions}
          />
          <AccountStatusCard userId={student.user.id} username={student.user.username} isActive={student.user.isActive} />
        </div>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3" aria-labelledby="class-history">
            <h2 id="class-history" className="text-lg font-semibold">
              Riwayat kelas
            </h2>
            <div className="surface overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kelas</TableHead>
                    <TableHead>Tahun ajaran</TableHead>
                    <TableHead>Mulai</TableHead>
                    <TableHead>Sampai</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {student.enrollments.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                        Belum pernah terdaftar di kelas.
                      </TableCell>
                    </TableRow>
                  )}
                  {student.enrollments.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">
                        <span className="flex flex-wrap items-center gap-2">
                          {e.class.name}
                          {e.id === current?.id && <Badge variant="success">Sekarang</Badge>}
                          {upcoming.some((u) => u.id === e.id) && <Badge variant="outline">Akan datang</Badge>}
                        </span>
                      </TableCell>
                      <TableCell>{e.class.academicYear.name}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDay(e.joinedAt)}</TableCell>
                      {/* Kelas yang baru dimulai besok belum berlaku "sekarang". */}
                      <TableCell className="whitespace-nowrap">{e.leftAt ? formatDay(e.leftAt) : isoDate(e.joinedAt) > today ? "seterusnya" : "sekarang"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          {active ? (
            <>
              <section className="flex flex-col gap-3" aria-labelledby="move-class">
                <h2 id="move-class" className="text-lg font-semibold">
                  {current ? "Pindah kelas" : "Daftarkan ke kelas"}
                </h2>
                <MoveClassForm
                  action={moveStudentClass.bind(null, id)}
                  studentName={student.name}
                  current={current ? { name: current.class.name, joinedAt: isoDate(current.joinedAt) } : null}
                  groups={classGroups}
                  today={today}
                />
              </section>
              <section className="flex flex-col gap-3" aria-labelledby="exit">
                <h2 id="exit" className="text-lg font-semibold">
                  Pindah sekolah, keluar, atau lulus
                </h2>
                <p className="text-sm text-muted-foreground">
                  Untuk kelas XII di akhir tahun ajaran, kelulusan satu kelas sekaligus lebih cepat lewat menu Kelas → Kenaikan kelas.
                </p>
                <ExitForm action={exitStudent.bind(null, id)} studentName={student.name} currentClass={current?.class.name ?? null} today={today} />
              </section>
            </>
          ) : (
            <section className="surface flex flex-col gap-3 p-5" aria-labelledby="inactive">
              <h2 id="inactive" className="text-lg font-semibold">
                Status: {STUDENT_STATUS_LABEL[student.status]}
              </h2>
              <p className="text-muted-foreground">
                Siswa ini tidak lagi dihitung di daftar hadir. Riwayat kehadirannya tetap tersimpan. Jika status ini salah input, kembalikan ke Aktif lalu
                daftarkan lagi ke kelasnya.
              </p>
              <ConfirmActionButton
                action={reactivateStudent.bind(null, id)}
                label="Kembalikan status Aktif"
                confirmLabel={`Kembalikan ${student.name} ke status Aktif dan aktifkan akun loginnya?`}
                variant="outline"
              />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
