// I4-06: kenaikan satu kelas dan pembatalannya (MG-12), dari src/app/admin/kelas/kenaikan/[id]/page.tsx dan
// src/app/admin/kelas/kenaikan/actions.ts. Diproses per kelas dalam satu transaksi.
import { fail, redirect } from "@sveltejs/kit";
import { and, eq, inArray } from "drizzle-orm";
import { classNameFor, compareClasses, formatDay, gradeLabel, isoDate } from "#lib/academic.js";
import { fieldError, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { canGraduate, isValidTarget, promotionSummary, proposeRepeat, proposeTarget } from "#lib/promotion.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { isCheckViolation, isExclusionViolation } from "#lib/server/db-errors.js";
import { setFlash } from "#lib/server/flash.js";
import { found, requireId } from "#lib/server/params.js";
import { classEnrollments, classes, students, users } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { CLASS_COLUMNS, getPromotionStudents, getPromotionYears, outcomeOf } from "../promotion.server.js";
import type { Actions, PageServerLoad } from "./$types";

const YEAR_COLUMNS = { id: true, name: true, startDate: true, endDate: true } as const;

export const load: PageServerLoad = async ({ locals, params, url }) => {
  requireRole(locals, "ADMIN");
  const source = found(
    await db.query.classes.findFirst({
      where: { id: requireId(params.id) },
      columns: CLASS_COLUMNS,
      with: { major: { columns: { code: true } }, academicYear: { columns: YEAR_COLUMNS } },
    }),
  );
  const sourceYear = source.academicYear;
  const { target } = await getPromotionYears(String(sourceYear.id), url.searchParams.get("ke"));
  const page = {
    sourceName: source.name,
    sourceYearName: sourceYear.name,
    backHref: `/admin/kelas/kenaikan?dari=${sourceYear.id}${target ? `&ke=${target.id}` : ""}`,
  };
  if (!target || target.startDate <= sourceYear.endDate) return { ...page, promotion: null };

  const [targetClasses, sourceYearClasses, studentsByClass] = await Promise.all([
    db.query.classes.findMany({ where: { academicYearId: target.id }, columns: CLASS_COLUMNS }),
    db.query.classes.findMany({ where: { academicYearId: sourceYear.id }, columns: CLASS_COLUMNS }),
    getPromotionStudents([source.id], sourceYear, target),
  ]);
  targetClasses.sort(compareClasses);
  const roster = (studentsByClass.get(source.id) ?? []).map((s) => ({ ...s, outcome: outcomeOf(s, source.grade) }));
  const pending = roster.filter((s) => s.outcome === "pending");
  const processed = roster.filter((s) => s.outcome !== "pending");
  const proposal = proposeTarget(source, targetClasses, sourceYearClasses);
  const repeat = proposeRepeat(source, targetClasses);

  return {
    ...page,
    promotion: {
      target: { id: target.id, name: target.name, startDate: isoDate(target.startDate) },
      sourceEndDate: isoDate(sourceYear.endDate),
      studentCount: roster.length,
      pending: pending.map((s) => ({ id: s.id, name: s.name, nis: s.nis })),
      processed: processed.map((s) => ({
        id: s.id,
        name: s.name,
        nis: s.nis,
        outcome: s.outcome as Exclude<typeof s.outcome, "pending">,
        targetClassName: s.targetClass?.name ?? null,
      })),
      targetOptions: targetClasses.filter((c) => c.grade === source.grade + 1).map((c) => ({ value: c.id, label: c.name })),
      repeatOptions: targetClasses.filter((c) => c.grade === source.grade).map((c) => ({ value: c.id, label: c.name })),
      defaultTarget: proposal.kind === "class" ? String(proposal.class.id) : proposal.kind === "graduate" ? "LULUS" : "",
      defaultRepeat: repeat?.id ?? null,
      /** Nama kelas tujuan usulan yang belum ada di tahun ajaran tujuan. */
      missingName: proposal.kind === "missing" ? classNameFor(proposal.grade, source.major.code, source.section) : null,
      nextGradeLabel: gradeLabel(source.grade + 1),
      newClassHref: `/admin/kelas/baru?tahun=${target.id}&tingkat=${source.grade + 1}&jurusan=${source.majorId}&rombel=${source.section}&kembali=${source.id}`,
      canGraduate: canGraduate(source),
      beforeTargetStart: schoolNow().date < isoDate(target.startDate),
      undoableCount: processed.filter((s) => s.outcome !== "left").length,
    },
  };
};

/** Kelas asal, tahun ajaran asal dan tujuan, serta siswanya, dibaca ulang saat action dijalankan. */
async function loadContext(sourceClassId: number, formData: FormData) {
  const targetYearId = parseId(String(formData.get("targetYearId") ?? ""));
  if (!targetYearId) return null;
  const [source, targetYear] = await Promise.all([
    db.query.classes.findFirst({
      where: { id: sourceClassId },
      columns: CLASS_COLUMNS,
      with: { academicYear: { columns: YEAR_COLUMNS } },
    }),
    db.query.academicYears.findFirst({
      where: { id: targetYearId },
      columns: YEAR_COLUMNS,
      with: { classes: { columns: CLASS_COLUMNS } },
    }),
  ]);
  if (!source || !targetYear) return null;
  if (targetYear.startDate <= source.academicYear.endDate) return null;
  const roster = (await getPromotionStudents([source.id], source.academicYear, targetYear)).get(source.id) ?? [];
  return { source, sourceYear: source.academicYear, targetYear, roster };
}

export const actions: Actions = {
  promote: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();
    const ctx = await loadContext(requireId(params.id), formData);
    if (!ctx) {
      return fail(404, {
        message: "Kelas atau tahun ajaran tujuan tidak ditemukan. Kembali ke halaman Kenaikan kelas.",
      } satisfies FormState);
    }
    const { source, sourceYear, targetYear, roster } = ctx;

    // Kelas tujuan untuk siswa yang naik, atau lulus.
    const targetValue = String(formData.get("target") ?? "");
    let target: (typeof targetYear.classes)[number] | null = null;
    if (targetValue === "LULUS") {
      if (!canGraduate(source)) return fail(400, fieldError("target", "Hanya kelas XII yang bisa diproses lulus.", formData));
    } else {
      target = targetYear.classes.find((c) => String(c.id) === targetValue) ?? null;
      if (!target) return fail(400, fieldError("target", "Pilih kelas tujuan.", formData));
      if (!isValidTarget(source, target, "promote")) {
        return fail(400, fieldError("target", `Kelas tujuan harus kelas ${gradeLabel(source.grade + 1)}.`, formData));
      }
    }

    // Daftar siswa harus sama dengan yang dilihat admin saat halaman dibuka.
    const pending = roster.filter((s) => outcomeOf(s, source.grade) === "pending");
    if (pending.length === 0) return fail(409, { message: `Semua siswa ${source.name} sudah diproses.` } satisfies FormState);
    const shown = new Set(formData.getAll("students").map(String));
    if (shown.size !== pending.length || pending.some((s) => !shown.has(String(s.id)))) {
      return fail(409, {
        message: "Daftar siswa kelas ini berubah sejak halaman dibuka. Muat ulang halaman, lalu periksa lagi sebelum menyimpan.",
      } satisfies FormState);
    }

    const promotedIds = new Set(formData.getAll("naik").map(String));
    const promoted = pending.filter((s) => promotedIds.has(String(s.id)));
    const repeats: { student: (typeof pending)[number]; cls: (typeof targetYear.classes)[number] }[] = [];
    for (const s of pending) {
      if (promotedIds.has(String(s.id))) continue;
      const cls = targetYear.classes.find((c) => String(c.id) === String(formData.get(`tinggal_${s.id}`) ?? ""));
      if (!cls || !isValidTarget(source, cls, "repeat")) {
        return fail(400, fieldError(`tinggal_${s.id}`, `Pilih kelas ${gradeLabel(source.grade)} untuk ${s.name}.`, formData));
      }
      repeats.push({ student: s, cls });
    }

    const startDate = targetYear.startDate;
    try {
      await db.transaction(async (tx) => {
        // Riwayat kelas asal ditutup pada hari terakhir tahun ajaran asal. Prisma `updateMany` menjadi satu
        // `update ... where id in (...)`, dan `createMany` menjadi satu insert banyak baris.
        await tx
          .update(classEnrollments)
          .set({ leftAt: sourceYear.endDate })
          .where(
            inArray(
              classEnrollments.id,
              pending.map((s) => s.enrollmentId),
            ),
          );
        const creates = [
          ...(target ? promoted.map((s) => ({ studentId: s.id, classId: target.id, joinedAt: startDate })) : []),
          ...repeats.map((r) => ({ studentId: r.student.id, classId: r.cls.id, joinedAt: startDate })),
        ];
        if (creates.length) await tx.insert(classEnrollments).values(creates);
        if (!target && promoted.length) {
          await tx
            .update(students)
            .set({ status: "LULUS" })
            .where(
              inArray(
                students.id,
                promoted.map((s) => s.id),
              ),
            );
          await tx
            .update(users)
            .set({ isActive: false })
            .where(
              inArray(
                users.id,
                promoted.map((s) => s.userId),
              ),
            );
        }
      });
    } catch (error) {
      // Penjaga terakhir dari database: riwayat kelas seorang siswa tidak boleh tumpang tindih.
      if (isExclusionViolation(error) || isCheckViolation(error)) {
        return fail(409, {
          message:
            "Sebagian siswa sudah punya riwayat kelas yang bertabrakan dengan tahun ajaran tujuan. Muat ulang halaman, lalu periksa lagi.",
        } satisfies FormState);
      }
      throw error;
    }

    await logAudit({
      userId: admin.id,
      action: "CLASS_PROMOTE",
      entity: "classes",
      entityId: source.id,
      detail: {
        from: `${source.name} ${sourceYear.name}`,
        toYear: targetYear.name,
        target: target?.name ?? "LULUS",
        promoted: promoted.length,
        repeated: repeats.map((r) => ({ nis: r.student.nis, className: r.cls.name })),
      },
    });

    const summary = promotionSummary(source.name, target?.name ?? null, promoted.length, repeats.length);
    setFlash(target || promoted.length === 0 ? summary : `${summary} Akun login siswa yang lulus dinonaktifkan.`);
    redirect(303, `/admin/kelas/kenaikan?dari=${sourceYear.id}&ke=${targetYear.id}`);
  },

  /**
   * Membatalkan kenaikan satu kelas, selama tahun ajaran tujuan belum dimulai (belum ada absensi di
   * kelas barunya). Setelah itu, perbaikan dilakukan per siswa lewat Pindah kelas.
   */
  undo: async ({ request, locals, params }) => {
    const admin = requireRole(locals, "ADMIN");
    const ctx = await loadContext(requireId(params.id), await request.formData());
    if (!ctx) return fail(404, { message: "Kelas atau tahun ajaran tujuan tidak ditemukan." } satisfies FormState);
    const { source, sourceYear, targetYear, roster } = ctx;

    if (schoolNow().date >= isoDate(targetYear.startDate)) {
      return fail(409, {
        message: `Tahun ajaran ${targetYear.name} sudah dimulai ${formatDay(targetYear.startDate)}, jadi kenaikan tidak bisa dibatalkan sekaligus. Perbaiki kelas siswa satu per satu lewat halaman siswa.`,
      } satisfies FormState);
    }
    const processed = roster.filter((s) => ["promoted", "repeated", "graduated"].includes(outcomeOf(s, source.grade)));
    if (processed.length === 0)
      return fail(409, { message: `Belum ada siswa ${source.name} yang diproses.` } satisfies FormState);
    const graduated = processed.filter((s) => outcomeOf(s, source.grade) === "graduated");

    await db.transaction(async (tx) => {
      // Prisma: `deleteMany({ where: { studentId: { in }, class: { academicYearId } } })`. Query builder Drizzle
      // tidak punya filter lewat relasi, jadi kelas tahun ajaran tujuan dipilih dengan subquery.
      await tx.delete(classEnrollments).where(
        and(
          inArray(
            classEnrollments.studentId,
            processed.map((s) => s.id),
          ),
          inArray(
            classEnrollments.classId,
            tx.select({ id: classes.id }).from(classes).where(eq(classes.academicYearId, targetYear.id)),
          ),
        ),
      );
      // Urutannya penting: riwayat tahun tujuan dihapus dulu, baru riwayat lama dibuka lagi. Jika dibalik, aturan
      // "riwayat kelas tidak boleh tumpang tindih" di database menolaknya.
      await tx
        .update(classEnrollments)
        .set({ leftAt: null })
        .where(
          inArray(
            classEnrollments.id,
            processed.map((s) => s.enrollmentId),
          ),
        );
      if (graduated.length) {
        await tx
          .update(students)
          .set({ status: "AKTIF" })
          .where(
            inArray(
              students.id,
              graduated.map((s) => s.id),
            ),
          );
        await tx
          .update(users)
          .set({ isActive: true })
          .where(
            inArray(
              users.id,
              graduated.map((s) => s.userId),
            ),
          );
      }
    });

    await logAudit({
      userId: admin.id,
      action: "CLASS_PROMOTE_UNDO",
      entity: "classes",
      entityId: source.id,
      detail: { from: `${source.name} ${sourceYear.name}`, toYear: targetYear.name, students: processed.length },
    });
    setFlash(
      `Kenaikan ${source.name} dibatalkan. ${processed.length} siswa kembali tercatat di ${source.name} (${sourceYear.name}).`,
    );
    redirect(303, `/admin/kelas/kenaikan?dari=${sourceYear.id}&ke=${targetYear.id}`);
  },
};
