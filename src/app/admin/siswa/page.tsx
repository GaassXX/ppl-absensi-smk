import Link from "next/link";
import { Upload } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import type { StudentStatus } from "@/generated/prisma/enums";
import { PageHeader } from "@/components/page-header";
import { AddButton, EditLink, EmptyRow, SearchBar } from "@/components/data-list";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { compareClassNames, enrolledOn, formatDay, yearRefDate } from "@/lib/academic";
import { getAcademicYears, getClasses, getCurrentAcademicYear } from "@/lib/queries/academic";
import { schoolNow } from "@/lib/attendance/server";
import { STUDENT_STATUS_LABEL } from "@/lib/validation/master-data";

const LIMIT = 200;
const STATUSES = Object.keys(STUDENT_STATUS_LABEL) as StudentStatus[];

export default async function StudentsPage({ searchParams }: PageProps<"/admin/siswa">) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const query = typeof sp.q === "string" ? sp.q.trim() : "";
  // Default hanya siswa aktif; lulusan dan yang pindah tetap bisa dilihat lewat filter status.
  const status = typeof sp.status === "string" ? (sp.status === "SEMUA" ? null : STATUSES.find((s) => s === sp.status) ?? "AKTIF") : "AKTIF";

  const [years, current] = await Promise.all([getAcademicYears(), getCurrentAcademicYear()]);
  const year = years.find((y) => String(y.id) === sp.tahun) ?? current;
  const today = schoolNow().date;
  // "Kelas" seorang siswa adalah kelasnya pada tanggal acuan tahun ajaran yang dipilih.
  const refDate = year ? yearRefDate(year, today) : today;
  const classes = year ? await getClasses(year.id) : [];
  const selectedClass = typeof sp.kelas === "string" ? classes.find((c) => c.name === sp.kelas) : undefined;

  const where: Prisma.StudentWhereInput = {
    ...(status && { status }),
    ...(selectedClass && { enrollments: { some: { classId: selectedClass.id, ...enrolledOn(refDate) } } }),
    ...(query && {
      OR: [{ name: { contains: query, mode: "insensitive" } }, { nis: { contains: query } }, { nisn: { contains: query } }],
    }),
  };

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      orderBy: { name: "asc" },
      take: LIMIT,
      select: {
        id: true,
        nis: true,
        nisn: true,
        name: true,
        status: true,
        parent: { select: { name: true } },
        user: { select: { isActive: true, mustChangePassword: true } },
        enrollments: { where: enrolledOn(refDate), select: { class: { select: { name: true } } } },
      },
    }),
    prisma.student.count({ where }),
  ]);
  const rows = students
    .map((s) => ({ ...s, className: s.enrollments[0]?.class.name ?? null }))
    .sort((a, b) => compareClassNames(a.className ?? "~", b.className ?? "~") || a.name.localeCompare(b.name, "id"));

  const isCurrentYear = year?.id === current?.id;
  const filtered = !!query || !!selectedClass || status !== "AKTIF";
  const hidden: Record<string, string> = year && !isCurrentYear ? { tahun: String(year.id) } : {};

  return (
    <>
      <PageHeader
        title="Data Siswa"
        description={
          <>
            {total} siswa{filtered ? " sesuai pencarian" : " aktif"}
            {year && (
              <>
                {" "}
                · kelas menurut tahun ajaran <strong>{year.name}</strong>
                {refDate !== today && ` per ${formatDay(refDate)}`}
              </>
            )}
          </>
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href={selectedClass ? `/admin/siswa/impor?kelas=${selectedClass.id}` : "/admin/siswa/impor"}
              className={buttonVariants({ variant: "outline" })}
            >
              <Upload aria-hidden />
              Impor CSV
            </Link>
            <AddButton href={selectedClass ? `/admin/siswa/baru?kelas=${encodeURIComponent(selectedClass.name)}` : "/admin/siswa/baru"} label="Tambah siswa" />
          </div>
        }
      />
      {years.length > 1 && (
        <nav className="mb-3 flex flex-wrap items-center gap-2 text-sm" aria-label="Tahun ajaran">
          <span className="text-muted-foreground">Tahun ajaran:</span>
          {years.map((y) => (
            <Link
              key={y.id}
              href={y.id === current?.id ? "/admin/siswa" : `/admin/siswa?tahun=${y.id}`}
              aria-current={y.id === year?.id ? "page" : undefined}
              className={
                y.id === year?.id
                  ? "rounded-full bg-primary px-3 py-1.5 font-medium text-primary-foreground"
                  : "rounded-full bg-muted px-3 py-1.5 text-muted-foreground hover:text-foreground"
              }
            >
              {y.name}
              {y.id === current?.id ? " (berjalan)" : ""}
            </Link>
          ))}
        </nav>
      )}
      <SearchBar
        q={query}
        placeholder="Cari nama, NIS, atau NISN"
        hidden={hidden}
        filters={[
          { name: "kelas", value: selectedClass?.name, label: "Kelas", options: classes.map((c) => c.name) },
          {
            name: "status",
            value: status ?? "SEMUA",
            label: "Status",
            allLabel: null,
            options: [...STATUSES.map((s) => ({ value: s, label: `Status: ${STUDENT_STATUS_LABEL[s]}` })), { value: "SEMUA", label: "Status: semua" }],
          },
        ]}
      />
      <div className="surface overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NIS / NISN</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead>Orang tua</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <EmptyRow colSpan={6}>
                {filtered ? (
                  "Tidak ada siswa yang sesuai pencarian."
                ) : (
                  <>
                    Belum ada siswa.{" "}
                    <Link href="/admin/siswa/impor" className="font-medium text-primary underline underline-offset-4">
                      Impor satu kelas dari CSV
                    </Link>{" "}
                    atau tambahkan satu per satu.
                  </>
                )}
              </EmptyRow>
            )}
            {rows.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="tabular-nums">
                  {s.nis}
                  <span className="block text-sm text-muted-foreground">{s.nisn ?? "NISN belum diisi"}</span>
                </TableCell>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{s.className ?? <span className="text-muted-foreground">-</span>}</TableCell>
                <TableCell className="text-muted-foreground">{s.parent?.name ?? "-"}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {s.status !== "AKTIF" ? (
                      <Badge variant="outline">{STUDENT_STATUS_LABEL[s.status]}</Badge>
                    ) : !s.user.isActive ? (
                      <Badge variant="destructive">Akun nonaktif</Badge>
                    ) : (
                      <Badge variant="success">Aktif</Badge>
                    )}
                    {/* Siswa yang belum pernah login dengan password awal = NIS (PU-14). */}
                    {s.user.isActive && s.user.mustChangePassword && <Badge variant="warning">Password awal</Badge>}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <EditLink href={`/admin/siswa/${s.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {total > LIMIT && (
        <p className="mt-3 text-sm text-muted-foreground">
          Menampilkan {LIMIT} dari {total} siswa. Persempit dengan pencarian atau filter kelas.
        </p>
      )}
    </>
  );
}
