// I4-02: ubah dan hapus tahun ajaran (MG-11), dari src/app/admin/tahun-ajaran/[id]/page.tsx dan
// `updateAcademicYear`/`deleteAcademicYear` di src/app/admin/tahun-ajaran/actions.ts.
import { error, fail, redirect } from "@sveltejs/kit";
import { eq, inArray, max, min } from "drizzle-orm";
import { dbDate, formatDay, isoDate, startYearOf } from "#lib/academic.js";
import { fieldError, fieldErrors, invalidForm, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { academicYears, attendanceSessions, classes, schedules, semesters } from "#lib/server/schema.js";
import { yearDateIssues, yearDatesSchema } from "#lib/validation/academic.js";
import { findOverlap, overlapMessage, readYearForm, semesterData, yearSummary } from "../academic-year.server.js";
import type { Actions, PageServerLoad } from "./$types";

const findYear = (id: number) =>
  db.query.academicYears.findFirst({
    where: { id },
    with: { semesters: { orderBy: { number: "asc" } } },
    extras: { classCount: (t) => db.$count(classes, eq(classes.academicYearId, t.id)) },
  });

/** Jumlah jadwal di kedua semester. Pengganti filter relasi Prisma `{ semester: { academicYearId } }`. */
const countSchedules = (yearId: number) =>
  db.$count(
    schedules,
    inArray(schedules.semesterId, db.select({ id: semesters.id }).from(semesters).where(eq(semesters.academicYearId, yearId))),
  );

export const load: PageServerLoad = async ({ locals, params }) => {
  requireRole(locals, "ADMIN");
  const id = requireId(params.id);
  const year = found(await findYear(id));
  const startYear = startYearOf(year.name);
  if (!startYear) error(404, "Halaman tidak ditemukan");
  const scheduleCount = await countSchedules(id);
  const sem = (n: number) => year.semesters.find((s) => s.number === n);
  const s1 = sem(1);
  const s2 = sem(2);
  return {
    year: { id, name: year.name, classCount: year.classCount, scheduleCount },
    startYear,
    dates: {
      startDate: isoDate(year.startDate),
      endDate: isoDate(year.endDate),
      sem1Start: s1 ? isoDate(s1.startDate) : "",
      sem1End: s1 ? isoDate(s1.endDate) : "",
      sem2Start: s2 ? isoDate(s2.startDate) : "",
      sem2End: s2 ? isoDate(s2.endDate) : "",
    },
  };
};

export const actions: Actions = {
  update: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const yearId = requireId(params.id);
    const existing = await db.query.academicYears.findFirst({ where: { id: yearId }, with: { semesters: true } });
    if (!existing) return fail(404, { message: "Tahun ajaran tidak ditemukan." } satisfies FormState);
    const startYear = startYearOf(existing.name);
    if (startYear === null) return fail(400, { message: "Nama tahun ajaran tidak valid." } satisfies FormState);

    const formData = await request.formData();
    const parsed = yearDatesSchema.safeParse(readYearForm(formData));
    if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
    const v = parsed.data;
    const issues: [string, string][] = yearDateIssues(startYear, v);

    // Sesi yang sudah dibuka harus tetap berada di dalam semesternya.
    for (const semester of existing.semesters) {
      const [from, to] = semester.number === 1 ? [v.sem1Start, v.sem1End] : [v.sem2Start, v.sem2End];
      // `aggregate` Prisma dengan `_min` dan `_max` menjadi select `min()` dan `max()`.
      const [used] = await db
        .select({ first: min(attendanceSessions.sessionDate), last: max(attendanceSessions.sessionDate) })
        .from(attendanceSessions)
        .innerJoin(schedules, eq(attendanceSessions.scheduleId, schedules.id))
        .where(eq(schedules.semesterId, semester.id));
      const { first, last } = used;
      if (first && isoDate(first) < from) {
        issues.push([
          `sem${semester.number}Start`,
          `Sudah ada sesi pelajaran semester ini pada ${formatDay(first)}, jadi semester paling lambat dimulai tanggal itu.`,
        ]);
      }
      if (last && isoDate(last) > to) {
        issues.push([
          `sem${semester.number}End`,
          `Sudah ada sesi pelajaran semester ini pada ${formatDay(last)}, jadi semester paling cepat selesai tanggal itu.`,
        ]);
      }
    }
    if (issues.length) return fail(400, fieldErrors(issues, formData));

    const overlap = await findOverlap(v, yearId);
    if (overlap) return fail(400, fieldError("startDate", overlapMessage(overlap), formData));

    await db.transaction(async (tx) => {
      await tx
        .update(academicYears)
        .set({ startDate: dbDate(v.startDate), endDate: dbDate(v.endDate) })
        .where(eq(academicYears.id, yearId));
      for (const s of semesterData(v)) {
        // `upsert` dengan kunci gabungan (tahun ajaran, nomor semester).
        await tx
          .insert(semesters)
          .values({ academicYearId: yearId, ...s })
          .onConflictDoUpdate({
            target: [semesters.academicYearId, semesters.number],
            set: { startDate: s.startDate, endDate: s.endDate },
          });
      }
    });

    await logAudit({
      userId: admin.id,
      action: "ACADEMIC_YEAR_UPDATE",
      entity: "academic_years",
      entityId: yearId,
      detail: {
        before: {
          startDate: isoDate(existing.startDate),
          endDate: isoDate(existing.endDate),
          semesters: existing.semesters.map((s) => ({
            number: s.number,
            startDate: isoDate(s.startDate),
            endDate: isoDate(s.endDate),
          })),
        },
        after: v,
      },
    });
    setFlash(`Tahun ajaran ${existing.name} disimpan. ${yearSummary(v)}`);
    redirect(303, "/admin/tahun-ajaran");
  },

  delete: async ({ locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const yearId = requireId(params.id);
    const year = await findYear(yearId);
    if (!year) return fail(404, { message: "Tahun ajaran tidak ditemukan." } satisfies FormState);
    const scheduleCount = await countSchedules(yearId);
    if (year.classCount > 0 || scheduleCount > 0) {
      return fail(400, {
        message: `Tahun ajaran ${year.name} sudah punya ${year.classCount} kelas dan ${scheduleCount} jadwal, jadi tidak bisa dihapus.`,
      } satisfies FormState);
    }

    // Kedua semesternya ikut terhapus oleh foreign key `on delete cascade`.
    await db.delete(academicYears).where(eq(academicYears.id, yearId));
    await logAudit({
      userId: admin.id,
      action: "ACADEMIC_YEAR_DELETE",
      entity: "academic_years",
      entityId: yearId,
      detail: { name: year.name },
    });
    setFlash(`Tahun ajaran ${year.name} dihapus.`);
    redirect(303, "/admin/tahun-ajaran");
  },
};
