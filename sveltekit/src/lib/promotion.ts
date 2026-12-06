// Kenaikan kelas dan kelulusan (I4-06, docs/arsip/iterasi-4-langkah-1.md). Fungsi murni agar mudah diuji.
// Query dan penyimpanannya ada di src/app/admin/kelas/kenaikan.

export type PromotionClass = { id: number; name: string; grade: number; majorId: number; section: number };

export type TargetProposal =
  | { kind: "class"; class: PromotionClass }
  | { kind: "graduate" }
  /** Kelas tujuan belum ada di tahun ajaran tujuan: admin memilih sendiri atau membuatnya dulu. */
  | { kind: "missing"; grade: number };

/**
 * Kelas tujuan usulan: tingkat berikutnya dengan jurusan dan nomor rombel yang sama.
 * Kelas XII (atau XIII) diusulkan lulus, kecuali jurusannya punya kelas XIII (SMK 4 tahun).
 * `sourceYearClasses` dipakai untuk mengenali jurusan 4 tahun walaupun kelas XIII tahun tujuan belum dibuat.
 */
export function proposeTarget(
  source: PromotionClass,
  targets: PromotionClass[],
  sourceYearClasses: PromotionClass[] = [],
): TargetProposal {
  const next = source.grade + 1;
  const exact = targets.find((t) => t.grade === next && t.majorId === source.majorId && t.section === source.section);
  if (exact) return { kind: "class", class: exact };
  if (source.grade >= 12) {
    const hasNextGrade = [...targets, ...sourceYearClasses].some((t) => t.grade === next && t.majorId === source.majorId);
    if (!hasNextGrade) return { kind: "graduate" };
  }
  return { kind: "missing", grade: next };
}

/** Kelas usulan untuk siswa yang tinggal kelas: tingkat yang sama, sebisa mungkin jurusan dan rombel yang sama. */
export function proposeRepeat(source: PromotionClass, targets: PromotionClass[]) {
  const sameGrade = targets.filter((t) => t.grade === source.grade);
  return (
    sameGrade.find((t) => t.majorId === source.majorId && t.section === source.section) ??
    sameGrade.find((t) => t.majorId === source.majorId) ??
    sameGrade[0] ??
    null
  );
}

/** Kelas tujuan yang sah: tingkat berikutnya (naik) atau tingkat yang sama (tinggal kelas). */
export function isValidTarget(source: { grade: number }, target: { grade: number }, kind: "promote" | "repeat") {
  return kind === "promote" ? target.grade === source.grade + 1 : target.grade === source.grade;
}

/** Pilihan kelulusan hanya untuk tingkat XII ke atas. */
export function canGraduate(source: { grade: number }) {
  return source.grade >= 12;
}

/**
 * Ringkasan pratinjau dan pesan sukses, misalnya "XI RPL 1 → XII RPL 1: 30 siswa naik, 1 tinggal kelas."
 * atau "XII RPL 1: 32 siswa lulus." `target = null` berarti lulus.
 */
export function promotionSummary(sourceName: string, target: string | null, promoted: number, repeated: number) {
  const parts = [target === null ? `${promoted} siswa lulus` : `${promoted} siswa naik`];
  if (repeated > 0) parts.push(`${repeated} tinggal kelas`);
  return `${target === null ? sourceName : `${sourceName} → ${target}`}: ${parts.join(", ")}.`;
}
