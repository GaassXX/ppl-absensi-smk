"use server";

// Kenaikan kelas dan kelulusan (I4-06). Diproses per kelas dalam satu transaksi.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, type FormState } from "@/lib/forms";
import { formatDay, gradeLabel, isoDate } from "@/lib/academic";
import { canGraduate, isValidTarget, promotionSummary } from "@/lib/promotion";
import { schoolNow } from "@/lib/attendance/server";
import { getPromotionStudents, outcomeOf } from "./data";

const CLASS_SELECT = { id: true, name: true, grade: true, majorId: true, section: true } as const;
const YEAR_SELECT = { id: true, name: true, startDate: true, endDate: true } as const;

async function loadContext(sourceClassId: number, targetYearId: number) {
  const [source, targetYear] = await Promise.all([
    prisma.schoolClass.findUnique({ where: { id: sourceClassId }, select: { ...CLASS_SELECT, academicYear: { select: YEAR_SELECT } } }),
    prisma.academicYear.findUnique({ where: { id: targetYearId }, select: { ...YEAR_SELECT, classes: { select: CLASS_SELECT } } }),
  ]);
  if (!source || !targetYear) return null;
  if (targetYear.startDate <= source.academicYear.endDate) return null;
  const students = (await getPromotionStudents([source.id], source.academicYear, targetYear)).get(source.id) ?? [];
  return { source, sourceYear: source.academicYear, targetYear, students };
}

function revalidateAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
}

export async function promoteClass(sourceClassId: number, targetYearId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const ctx = await loadContext(sourceClassId, targetYearId);
  if (!ctx) return { message: "Kelas atau tahun ajaran tujuan tidak ditemukan. Kembali ke halaman Kenaikan kelas." };
  const { source, sourceYear, targetYear, students } = ctx;

  // Kelas tujuan untuk siswa yang naik, atau lulus.
  const targetValue = String(formData.get("target") ?? "");
  let target: (typeof targetYear.classes)[number] | null = null;
  if (targetValue === "LULUS") {
    if (!canGraduate(source)) return fieldError("target", "Hanya kelas XII yang bisa diproses lulus.", formData);
  } else {
    target = targetYear.classes.find((c) => String(c.id) === targetValue) ?? null;
    if (!target) return fieldError("target", "Pilih kelas tujuan.", formData);
    if (!isValidTarget(source, target, "promote")) {
      return fieldError("target", `Kelas tujuan harus kelas ${gradeLabel(source.grade + 1)}.`, formData);
    }
  }

  // Daftar siswa harus sama dengan yang dilihat admin saat halaman dibuka.
  const pending = students.filter((s) => outcomeOf(s, source.grade) === "pending");
  if (pending.length === 0) return { message: `Semua siswa ${source.name} sudah diproses.` };
  const shown = new Set(formData.getAll("students").map(String));
  if (shown.size !== pending.length || pending.some((s) => !shown.has(String(s.id)))) {
    return { message: "Daftar siswa kelas ini berubah sejak halaman dibuka. Muat ulang halaman, lalu periksa lagi sebelum menyimpan." };
  }

  const promotedIds = new Set(formData.getAll("naik").map(String));
  const promoted = pending.filter((s) => promotedIds.has(String(s.id)));
  const repeats: { student: (typeof pending)[number]; cls: (typeof targetYear.classes)[number] }[] = [];
  for (const s of pending) {
    if (promotedIds.has(String(s.id))) continue;
    const cls = targetYear.classes.find((c) => String(c.id) === String(formData.get(`tinggal_${s.id}`) ?? ""));
    if (!cls || !isValidTarget(source, cls, "repeat")) {
      return fieldError(`tinggal_${s.id}`, `Pilih kelas ${gradeLabel(source.grade)} untuk ${s.name}.`, formData);
    }
    repeats.push({ student: s, cls });
  }

  const startDate = targetYear.startDate;
  try {
    await prisma.$transaction(async (tx) => {
      // Riwayat kelas asal ditutup pada hari terakhir tahun ajaran asal.
      await tx.classEnrollment.updateMany({ where: { id: { in: pending.map((s) => s.enrollmentId) } }, data: { leftAt: sourceYear.endDate } });
      const creates = [
        ...(target ? promoted.map((s) => ({ studentId: s.id, classId: target.id, joinedAt: startDate })) : []),
        ...repeats.map((r) => ({ studentId: r.student.id, classId: r.cls.id, joinedAt: startDate })),
      ];
      if (creates.length) await tx.classEnrollment.createMany({ data: creates });
      if (!target && promoted.length) {
        await tx.student.updateMany({ where: { id: { in: promoted.map((s) => s.id) } }, data: { status: "LULUS" } });
        await tx.user.updateMany({ where: { id: { in: promoted.map((s) => s.userId) } }, data: { isActive: false } });
      }
    });
  } catch (error) {
    // Penjaga terakhir dari database: riwayat kelas seorang siswa tidak boleh tumpang tindih.
    if (error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientUnknownRequestError) {
      return { message: "Sebagian siswa sudah punya riwayat kelas yang bertabrakan dengan tahun ajaran tujuan. Muat ulang halaman, lalu periksa lagi." };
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
  await setFlash(target || promoted.length === 0 ? summary : `${summary} Akun login siswa yang lulus dinonaktifkan.`);
  revalidateAll();
  redirect(`/admin/kelas/kenaikan?dari=${sourceYear.id}&ke=${targetYear.id}`);
}

/**
 * Membatalkan kenaikan satu kelas, selama tahun ajaran tujuan belum dimulai (belum ada absensi di
 * kelas barunya). Setelah itu, perbaikan dilakukan per siswa lewat Pindah kelas.
 */
export async function undoPromotion(sourceClassId: number, targetYearId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const ctx = await loadContext(sourceClassId, targetYearId);
  if (!ctx) return { message: "Kelas atau tahun ajaran tujuan tidak ditemukan." };
  const { source, sourceYear, targetYear, students } = ctx;

  if (schoolNow().date >= isoDate(targetYear.startDate)) {
    return {
      message: `Tahun ajaran ${targetYear.name} sudah dimulai ${formatDay(targetYear.startDate)}, jadi kenaikan tidak bisa dibatalkan sekaligus. Perbaiki kelas siswa satu per satu lewat halaman siswa.`,
    };
  }
  const processed = students.filter((s) => ["promoted", "repeated", "graduated"].includes(outcomeOf(s, source.grade)));
  if (processed.length === 0) return { message: `Belum ada siswa ${source.name} yang diproses.` };
  const graduated = processed.filter((s) => outcomeOf(s, source.grade) === "graduated");

  await prisma.$transaction(async (tx) => {
    await tx.classEnrollment.deleteMany({ where: { studentId: { in: processed.map((s) => s.id) }, class: { academicYearId: targetYear.id } } });
    await tx.classEnrollment.updateMany({ where: { id: { in: processed.map((s) => s.enrollmentId) } }, data: { leftAt: null } });
    if (graduated.length) {
      await tx.student.updateMany({ where: { id: { in: graduated.map((s) => s.id) } }, data: { status: "AKTIF" } });
      await tx.user.updateMany({ where: { id: { in: graduated.map((s) => s.userId) } }, data: { isActive: true } });
    }
  });

  await logAudit({
    userId: admin.id,
    action: "CLASS_PROMOTE_UNDO",
    entity: "classes",
    entityId: source.id,
    detail: { from: `${source.name} ${sourceYear.name}`, toYear: targetYear.name, students: processed.length },
  });
  await setFlash(`Kenaikan ${source.name} dibatalkan. ${processed.length} siswa kembali tercatat di ${source.name} (${sourceYear.name}).`);
  revalidateAll();
  redirect(`/admin/kelas/kenaikan?dari=${sourceYear.id}&ke=${targetYear.id}`);
}
