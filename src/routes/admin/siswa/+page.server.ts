// FR-02, I4-05: daftar siswa (MG-12), dari src/app/admin/siswa/page.tsx.
import { and, EmptyFilter, eq, exists, ilike, like, or, type SQL } from "drizzle-orm";
import { compareClassNames, enrolledOn, pickCurrent, yearRefDate } from "#lib/academic.js";
import type { StudentStatus } from "#lib/enums.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { enrollmentCoversSql, getAcademicYears, getClasses } from "#lib/server/queries/academic.js";
import { classEnrollments, students } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { STUDENT_STATUS_LABEL } from "#lib/validation/master-data.js";
import type { PageServerLoad } from "./$types";

const LIMIT = 200;
const STATUSES = Object.keys(STUDENT_STATUS_LABEL) as StudentStatus[];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const query = url.searchParams.get("q")?.trim() ?? "";
  const statusParam = url.searchParams.get("status");
  // Default hanya siswa aktif; lulusan dan yang pindah tetap bisa dilihat lewat filter status.
  const status =
    statusParam === null ? "AKTIF" : statusParam === "SEMUA" ? null : (STATUSES.find((s) => s === statusParam) ?? "AKTIF");

  const today = schoolNow().date;
  const years = await getAcademicYears();
  const current = pickCurrent(years, today);
  const year = years.find((y) => String(y.id) === url.searchParams.get("tahun")) ?? current;
  // "Kelas" seorang siswa adalah kelasnya pada tanggal acuan tahun ajaran yang dipilih.
  const refDate = year ? yearRefDate(year, today) : today;
  const classes = year ? await getClasses(year.id) : [];
  const selectedClass = classes.find((c) => c.name === url.searchParams.get("kelas"));

  // Prisma memakai objek `where` yang sama untuk `findMany` dan `count`. Di Drizzle, `db.$count` hanya menerima
  // kondisi SQL, jadi filternya ditulis sekali sebagai SQL: dipakai `db.$count`, dan dipakai `findMany` lewat `RAW`.
  // `t` adalah tabel siswa; di relational query namanya diganti alias (`"d0"`), jadi kolomnya diambil dari `t`.
  const filter = (t: typeof students): SQL | undefined =>
    and(
      status ? eq(t.status, status) : undefined,
      selectedClass
        ? exists(
            db
              .select({ id: classEnrollments.id })
              .from(classEnrollments)
              .where(
                and(
                  eq(classEnrollments.studentId, t.id),
                  eq(classEnrollments.classId, selectedClass.id),
                  enrollmentCoversSql(refDate),
                ),
              ),
          )
        : undefined,
      query ? or(ilike(t.name, `%${query}%`), like(t.nis, `%${query}%`), like(t.nisn, `%${query}%`)) : undefined,
    );

  const [found, total] = await Promise.all([
    db.query.students.findMany({
      where: { RAW: (t) => filter(t) ?? EmptyFilter },
      orderBy: { name: "asc" },
      limit: LIMIT,
      columns: { id: true, nis: true, nisn: true, name: true, status: true },
      with: {
        parent: { columns: { name: true } },
        user: { columns: { isActive: true, mustChangePassword: true } },
        enrollments: { where: enrolledOn(refDate), columns: {}, with: { class: { columns: { name: true } } } },
      },
    }),
    db.$count(students, filter(students)),
  ]);
  const rows = found
    .map((s) => ({
      id: s.id,
      nis: s.nis,
      nisn: s.nisn,
      name: s.name,
      status: s.status,
      parentName: s.parent?.name ?? null,
      isActive: s.user.isActive,
      mustChangePassword: s.user.mustChangePassword,
      className: s.enrollments[0]?.class.name ?? null,
    }))
    .sort((a, b) => compareClassNames(a.className ?? "~", b.className ?? "~") || a.name.localeCompare(b.name, "id"));

  const isCurrentYear = year?.id === current?.id;
  // Tahun ajaran yang sedang dibuka ikut terkirim saat mencari.
  const hidden: Record<string, string> = year && !isCurrentYear ? { tahun: String(year.id) } : {};
  return {
    rows,
    total,
    limit: LIMIT,
    query,
    status: status ?? "SEMUA",
    filtered: !!query || !!selectedClass || status !== "AKTIF",
    year: year ? { id: year.id, name: year.name } : null,
    years: years.map((y) => ({ id: y.id, name: y.name, isCurrent: y.id === current?.id })),
    hidden,
    refDate,
    today,
    classNames: classes.map((c) => c.name),
    selectedClass: selectedClass ? { id: selectedClass.id, name: selectedClass.name } : null,
  };
};
