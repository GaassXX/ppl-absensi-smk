// Aturan jadwal per semester (I4-07): bentrok dan salin jadwal dari semester lain.
// Fungsi murni tanpa database, diuji di schedule-plan.test.ts.
import { classNameKey } from "#lib/academic.js";
import { DAY_LABELS } from "#lib/schedule-time.js";

/** Satu jadwal di satu semester. Jam "HH:MM". */
export type Slot = { classId: number; teacherId: number; subjectId: number; day: number; start: string; end: string };

export function slotLabel(s: Pick<Slot, "day" | "start" | "end">) {
  return `${DAY_LABELS[s.day]} ${s.start}-${s.end}`;
}

/** Jadwal lain di semester yang sama yang bentrok: guru atau kelas yang sama, hari sama, jam beririsan. */
export function findClash<T extends Slot>(slot: Slot, others: T[]) {
  return others.find(
    (o) =>
      o.day === slot.day &&
      o.start < slot.end &&
      slot.start < o.end &&
      (o.teacherId === slot.teacherId || o.classId === slot.classId),
  );
}

export type CopySource = Slot & {
  id: number;
  className: string;
  subjectName: string;
  subjectActive: boolean;
  teacherName: string;
  teacherActive: boolean;
};

export type CopyPlan = {
  create: (Slot & { sourceId: number; className: string })[];
  skipped: { source: CopySource; reason: string }[];
};

/**
 * Menyalin jadwal ke semester lain. Dari tahun ajaran yang sama, kelasnya tetap; dari tahun ajaran
 * lain, kelas dicocokkan berdasarkan nama. Jadwal yang tidak bisa disalin dilaporkan beserta alasannya,
 * tidak dilewati diam-diam.
 */
export function planScheduleCopy(
  sources: CopySource[],
  { sameYear, targetClasses, existing }: { sameYear: boolean; targetClasses: { id: number; name: string }[]; existing: Slot[] },
): CopyPlan {
  const byKey = new Map(targetClasses.map((c) => [classNameKey(c.name), c]));
  const plan: CopyPlan = { create: [], skipped: [] };
  const sorted = [...sources].sort(
    (a, b) => a.day - b.day || a.start.localeCompare(b.start) || a.className.localeCompare(b.className),
  );

  for (const source of sorted) {
    const target = sameYear ? targetClasses.find((c) => c.id === source.classId) : byKey.get(classNameKey(source.className));
    if (!target) {
      plan.skipped.push({ source, reason: `Kelas ${source.className} tidak ada di tahun ajaran tujuan.` });
      continue;
    }
    if (!source.subjectActive) {
      plan.skipped.push({ source, reason: `Mapel ${source.subjectName} sudah nonaktif.` });
      continue;
    }
    if (!source.teacherActive) {
      plan.skipped.push({ source, reason: `Akun guru ${source.teacherName} nonaktif.` });
      continue;
    }
    const slot: Slot = {
      classId: target.id,
      teacherId: source.teacherId,
      subjectId: source.subjectId,
      day: source.day,
      start: source.start,
      end: source.end,
    };
    const same = existing.find(
      (e) =>
        e.classId === slot.classId &&
        e.subjectId === slot.subjectId &&
        e.teacherId === slot.teacherId &&
        e.day === slot.day &&
        e.start === slot.start &&
        e.end === slot.end,
    );
    if (same) {
      plan.skipped.push({ source, reason: "Sudah ada di semester tujuan." });
      continue;
    }
    const clash = findClash(slot, [...existing, ...plan.create]);
    if (clash) {
      plan.skipped.push({
        source,
        reason: `Bentrok dengan jadwal lain pada ${slotLabel(clash)} (${clash.teacherId === slot.teacherId ? "guru yang sama" : "kelas yang sama"}).`,
      });
      continue;
    }
    plan.create.push({ ...slot, sourceId: source.id, className: target.name });
  }
  return plan;
}
