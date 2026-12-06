// I4-06: data kenaikan kelas (MG-12), dari src/app/admin/kelas/kenaikan/data.ts.
// Pemanggil wajib sudah memanggil requireRole("ADMIN").
import { compareClasses, enrolledOn, isoDate, pickCurrent } from "#lib/academic.js";
import type { StudentStatus } from "#lib/enums.js";
import { proposeTarget, type PromotionClass, type TargetProposal } from "#lib/promotion.js";
import { db } from "#lib/server/db.js";
import { getAcademicYears } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";

export type PromotionYear = { id: number; name: string; startDate: Date; endDate: Date };

export const CLASS_COLUMNS = { id: true, name: true, grade: true, majorId: true, section: true } as const;

/**
 * Pasangan tahun ajaran asal dan tujuan. Default: tahun berjalan ke tahun berikutnya; jika tahun
 * berikutnya belum dibuat, tahun sebelumnya ke tahun berjalan (kenaikan yang dikerjakan setelah
 * tahun ajaran baru dimulai).
 */
export async function getPromotionYears(fromParam: string | null, toParam: string | null) {
  const years = await getAcademicYears();
  const current = pickCurrent(years, schoolNow().date);
  const ascending = [...years].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  const byId = (v: string | null) => (v === null ? undefined : ascending.find((y) => String(y.id) === v));
  const after = (year: PromotionYear) => ascending.find((y) => y.startDate > year.endDate) ?? null;
  const before = (year: PromotionYear) => ascending.filter((y) => y.endDate < year.startDate).at(-1) ?? null;

  let source = byId(fromParam) ?? null;
  let target = byId(toParam) ?? null;
  if (!source && !target && current) {
    const next = after(current);
    if (next) [source, target] = [current, next];
    else [source, target] = [before(current), current];
  }
  if (source && !target) target = after(source);
  if (target && !source) source = before(target);

  return { years: ascending, current, source, target, nextOfCurrent: current ? after(current) : null };
}

export type PromotionStudent = {
  id: number;
  name: string;
  nis: string;
  userId: number;
  status: StudentStatus;
  /** Riwayat kelas asal yang memuat hari terakhir tahun ajaran asal. */
  enrollmentId: number;
  /** Kelas siswa di tahun ajaran tujuan, jika sudah diproses. */
  targetClass: { name: string; grade: number } | null;
};

export type PromotionOutcome = "pending" | "promoted" | "repeated" | "graduated" | "left";

export function outcomeOf(student: PromotionStudent, sourceGrade: number): PromotionOutcome {
  if (student.targetClass) return student.targetClass.grade > sourceGrade ? "promoted" : "repeated";
  if (student.status === "LULUS") return "graduated";
  if (student.status !== "AKTIF") return "left";
  return "pending";
}

/**
 * Siswa kelas asal pada hari terakhir tahun ajaran asal, beserta kelasnya di tahun tujuan.
 * Siswa yang sudah pindah kelas atau keluar sebelum hari itu tidak ikut.
 */
export async function getPromotionStudents(classIds: number[], source: PromotionYear, target: PromotionYear) {
  const rows = await db.query.classEnrollments.findMany({
    where: { classId: { in: classIds }, ...enrolledOn(isoDate(source.endDate)) },
    columns: { id: true, classId: true },
    with: {
      student: {
        columns: { id: true, name: true, nis: true, userId: true, status: true },
        with: {
          // Prisma `take: 1` menjadi `limit: 1`; filter lewat relasi `class` menjadi EXISTS.
          enrollments: {
            where: { class: { academicYearId: target.id } },
            orderBy: { joinedAt: "asc" },
            limit: 1,
            columns: {},
            with: { class: { columns: { name: true, grade: true } } },
          },
        },
      },
    },
  });
  const byClass = new Map<number, PromotionStudent[]>();
  for (const r of rows) {
    const list = byClass.get(r.classId) ?? [];
    list.push({
      id: r.student.id,
      name: r.student.name,
      nis: r.student.nis,
      userId: r.student.userId,
      status: r.student.status,
      enrollmentId: r.id,
      targetClass: r.student.enrollments[0]?.class ?? null,
    });
    byClass.set(r.classId, list);
  }
  for (const list of byClass.values()) list.sort((a, b) => a.name.localeCompare(b.name, "id"));
  return byClass;
}

export type PromotionRow = {
  source: PromotionClass & { major: { code: string } };
  proposal: TargetProposal;
  students: PromotionStudent[];
  counts: Record<PromotionOutcome, number>;
};

/** Ringkasan kenaikan semua kelas tahun asal ke tahun tujuan. */
export async function getPromotionOverview(source: PromotionYear, target: PromotionYear) {
  const [sourceClasses, targetClasses] = await Promise.all([
    db.query.classes.findMany({
      where: { academicYearId: source.id },
      columns: CLASS_COLUMNS,
      with: { major: { columns: { code: true } } },
    }),
    db.query.classes.findMany({ where: { academicYearId: target.id }, columns: CLASS_COLUMNS }),
  ]);
  sourceClasses.sort(compareClasses);
  targetClasses.sort(compareClasses);
  const students = await getPromotionStudents(
    sourceClasses.map((c) => c.id),
    source,
    target,
  );

  const rows: PromotionRow[] = sourceClasses.map((c) => {
    const list = students.get(c.id) ?? [];
    const counts: Record<PromotionOutcome, number> = { pending: 0, promoted: 0, repeated: 0, graduated: 0, left: 0 };
    for (const s of list) counts[outcomeOf(s, c.grade)]++;
    return { source: c, proposal: proposeTarget(c, targetClasses, sourceClasses), students: list, counts };
  });
  return { rows, sourceClasses, targetClasses };
}
