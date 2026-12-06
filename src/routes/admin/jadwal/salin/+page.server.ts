// I4-07: salin jadwal dari semester lain, dengan pratinjau sebelum disimpan (MG-11), dari
// src/app/admin/jadwal/salin/page.tsx dan `copySchedules` di src/app/admin/jadwal/actions.ts.
import { fail, redirect } from "@sveltejs/kit";
import { count, eq } from "drizzle-orm";
import { pickCurrent, semesterLabel } from "#lib/academic.js";
import type { FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { getSemesters } from "#lib/server/queries/academic.js";
import { schoolNow } from "#lib/server/school-time.js";
import { schedules } from "#lib/server/schema.js";
import { slotLabel } from "#lib/schedule-plan.js";
import { timeToDate } from "#lib/schedule-time.js";
import { buildCopyPlan } from "../schedule.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const sp = url.searchParams;
  const [semesters, counts] = await Promise.all([
    getSemesters(),
    db
      .select({ semesterId: schedules.semesterId, count: count() })
      .from(schedules)
      .where(eq(schedules.isActive, true))
      .groupBy(schedules.semesterId),
  ]);
  const current = pickCurrent(semesters, schoolNow().date);
  const countOf = new Map(counts.map((c) => [c.semesterId, c.count]));
  const target = semesters.find((s) => String(s.id) === sp.get("ke")) ?? current ?? semesters[0];
  // Sumber default: semester terakhir sebelum tujuan yang punya jadwal.
  const source =
    semesters.find((s) => String(s.id) === sp.get("dari")) ??
    semesters.find((s) => s.id !== target?.id && s.startDate < (target?.startDate ?? new Date()) && (countOf.get(s.id) ?? 0) > 0);
  const plan = target && source ? await buildCopyPlan(target.id, source.id) : null;
  const label = (s: (typeof semesters)[number]) => `${semesterLabel(s)} (${countOf.get(s.id) ?? 0} jadwal)`;

  return {
    targetId: target?.id ?? null,
    sourceId: source?.id ?? null,
    sourceOptions: semesters.map((s) => ({ id: s.id, label: label(s) })),
    targetOptions: semesters.map((s) => ({ id: s.id, label: `${label(s)}${s.id === current?.id ? " · berjalan" : ""}` })),
    plan: !plan
      ? null
      : "error" in plan
        ? { error: plan.error }
        : {
            targetId: plan.target.id,
            sourceId: plan.source.id,
            targetLabel: semesterLabel(plan.target),
            sourceLabel: semesterLabel(plan.source),
            createCount: plan.result.create.length,
            skippedCount: plan.result.skipped.length,
            // Baris pratinjau: yang tidak disalin dulu, lalu yang akan disalin.
            rows: [
              ...plan.result.skipped.map(({ source: s, reason }) => ({
                key: `skip-${s.id}`,
                when: slotLabel(s),
                className: s.className,
                subjectName: s.subjectName,
                teacherName: s.teacherName,
                reason: reason as string | null,
              })),
              ...plan.result.create.map((c) => {
                const s = plan.sources.get(c.sourceId)!;
                return {
                  key: `copy-${c.sourceId}`,
                  when: slotLabel(c),
                  className: c.className,
                  subjectName: s.subjectName,
                  teacherName: s.teacherName,
                  reason: null,
                };
              }),
            ],
          },
  };
};

export const actions: Actions = {
  /** Menyalin jadwal aktif dari semester lain (I4-07). Rencana yang sama ditampilkan di pratinjau. */
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const targetId = parseId(String(formData.get("targetId") ?? ""));
    const sourceId = parseId(String(formData.get("sourceId") ?? ""));
    if (!targetId || !sourceId) return fail(404, { message: "Semester tidak ditemukan." } satisfies FormState);

    const plan = await buildCopyPlan(targetId, sourceId);
    if ("error" in plan) return fail(400, { message: plan.error } satisfies FormState);
    const { target, source, result } = plan;
    if (result.create.length === 0) {
      return fail(400, {
        message: "Tidak ada jadwal yang bisa disalin. Lihat alasannya di tabel pratinjau.",
      } satisfies FormState);
    }

    // `createMany` Prisma menjadi satu `insert` dengan banyak baris.
    await db.insert(schedules).values(
      result.create.map((c) => ({
        semesterId: target.id,
        classId: c.classId,
        subjectId: c.subjectId,
        teacherId: c.teacherId,
        day: c.day,
        startTime: timeToDate(c.start),
        endTime: timeToDate(c.end),
      })),
    );
    await logAudit({
      userId: admin.id,
      action: "SCHEDULE_COPY",
      entity: "schedules",
      detail: {
        from: semesterLabel(source),
        to: semesterLabel(target),
        created: result.create.length,
        skipped: result.skipped.map((s) => ({ id: s.source.id, reason: s.reason })),
      },
    });

    const skipped = result.skipped.length
      ? `\n${result.skipped.length} jadwal tidak disalin; alasannya tercatat di audit log dan terlihat di pratinjau sebelumnya.`
      : "";
    setFlash(`${result.create.length} jadwal disalin dari ${semesterLabel(source)} ke ${semesterLabel(target)}.${skipped}`);
    redirect(303, `/admin/jadwal?semester=${target.id}`);
  },
};
