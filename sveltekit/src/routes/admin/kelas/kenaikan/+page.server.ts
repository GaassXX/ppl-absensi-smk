// I4-06: kenaikan kelas dan kelulusan, dikerjakan per kelas (MG-12), dari src/app/admin/kelas/kenaikan/page.tsx.
import { fail } from "@sveltejs/kit";
import { academicYearName, classNameFor, isoDate, startYearOf } from "#lib/academic.js";
import type { FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { requireRole } from "#lib/server/auth.js";
import { copyClassesFromYear } from "../class.server.js";
import { getPromotionOverview, getPromotionYears } from "./promotion.server.js";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const { years, current, source, target, nextOfCurrent } = await getPromotionYears(
    url.searchParams.get("dari"),
    url.searchParams.get("ke"),
  );
  const currentStart = current ? startYearOf(current.name) : null;
  const nextName = currentStart !== null ? academicYearName(currentStart + 1) : "berikutnya";
  const base = {
    years: years.map((y) => ({ id: y.id, label: y.id === current?.id ? `${y.name} (berjalan)` : y.name })),
    currentName: current?.name ?? null,
    nextName,
  };
  if (!source || !target) return { ...base, pair: null };

  const invalid = target.startDate <= source.endDate;
  const overview = invalid ? null : await getPromotionOverview(source, target);
  return {
    ...base,
    pair: {
      source: { id: source.id, name: source.name, endDate: isoDate(source.endDate) },
      target: { id: target.id, name: target.name, startDate: isoDate(target.startDate) },
      invalid,
      // Tahun ajaran berikutnya belum dibuat, jadi yang tampil adalah kenaikan ke tahun berjalan.
      nextMissing: !nextOfCurrent && !!current && target.id === current.id,
      overview: overview && {
        sourceClassCount: overview.sourceClasses.length,
        targetClassCount: overview.targetClasses.length,
        rows: overview.rows.map((r) => ({
          id: r.source.id,
          name: r.source.name,
          grade: r.source.grade,
          studentCount: r.students.length,
          proposal: r.proposal.kind === "class" ? r.proposal.class.name : r.proposal.kind === "graduate" ? "Lulus" : null,
          /** Nama kelas usulan yang belum ada di tahun ajaran tujuan. */
          missingName:
            r.proposal.kind === "missing" ? classNameFor(r.proposal.grade, r.source.major.code, r.source.section) : null,
          counts: r.counts,
        })),
      },
    },
  };
};

export const actions: Actions = {
  /** Salin daftar kelas tahun asal ke tahun tujuan yang belum punya kelas, lalu kembali ke halaman ini. */
  copy: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const targetYearId = parseId(String(formData.get("targetYearId") ?? ""));
    const sourceYearId = parseId(String(formData.get("sourceYearId") ?? ""));
    if (!targetYearId || !sourceYearId) return fail(404, { message: "Tahun ajaran tidak ditemukan." } satisfies FormState);
    return copyClassesFromYear(admin, targetYearId, sourceYearId, "kenaikan");
  },
};
