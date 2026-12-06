// Jadwal pelajaran per semester (FR-03, D-07, I4-07, MG-11), dari src/app/admin/jadwal/actions.ts,
// form-data.ts, dan copy-plan.ts. Bagian yang dipakai beberapa halaman jadwal.
// Pemanggil wajib sudah memanggil requireRole("ADMIN").
import { compareClasses, gradeLabel, pickCurrent, semesterLabel } from "#lib/academic.js";
import { fieldError } from "#lib/forms.js";
import { db } from "#lib/server/db.js";
import { getSemesters } from "#lib/server/queries/academic.js";
import { getSubjectOptions, getTeacherOptions } from "#lib/server/queries/master-data.js";
import { schoolNow } from "#lib/server/school-time.js";
import { planScheduleCopy, findClash, slotLabel, type CopySource } from "#lib/schedule-plan.js";
import { DAY_LABELS, dateToTime } from "#lib/schedule-time.js";
import type { ClassGroup, SemesterChoice } from "./schedule-form.svelte";

export function readScheduleForm(formData: FormData) {
  return {
    semesterId: formData.get("semesterId"),
    classId: formData.get("classId"),
    subjectId: formData.get("subjectId"),
    teacherId: formData.get("teacherId"),
    day: formData.get("day"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
  };
}

export const SCHEDULE_WITH = {
  class: { columns: { name: true } },
  subject: { columns: { name: true } },
  teacher: { columns: { name: true } },
} as const;

type ScheduleInput = {
  semesterId: number;
  classId: number;
  teacherId: number;
  subjectId: number;
  day: number;
  startTime: string;
  endTime: string;
};

/** Jadwal aktif lain di semester yang sama yang bentrok (guru atau kelas sama, jam beririsan). */
export async function clashMessage(input: ScheduleInput, exceptId?: number) {
  const others = await db.query.schedules.findMany({
    where: { semesterId: input.semesterId, isActive: true, day: input.day, ...(exceptId ? { id: { ne: exceptId } } : {}) },
    with: SCHEDULE_WITH,
  });
  const slots = others.map((o) => ({ ...o, start: dateToTime(o.startTime), end: dateToTime(o.endTime) }));
  const clash = findClash({ ...input, start: input.startTime, end: input.endTime }, slots);
  if (!clash) return null;
  return clash.teacherId === input.teacherId
    ? `Bentrok dengan jadwal ${clash.teacher.name} di ${clash.class.name} (${clash.subject.name}, ${slotLabel(clash)}).`
    : `Kelas ${clash.class.name} sudah ada pelajaran ${clash.subject.name} pada ${slotLabel(clash)}.`;
}

/** Memeriksa semester, kelas (harus di tahun ajaran semester itu), mapel aktif, dan guru aktif. */
export async function checkReferences(
  data: { semesterId: number; classId: number; subjectId: number; teacherId: number },
  formData: FormData,
  keep: { subjectId?: number; teacherId?: number } = {},
) {
  const [semester, cls, subject, teacher] = await Promise.all([
    db.query.semesters.findFirst({ where: { id: data.semesterId }, with: { academicYear: { columns: { name: true } } } }),
    db.query.classes.findFirst({ where: { id: data.classId }, columns: { name: true, academicYearId: true } }),
    db.query.subjects.findFirst({ where: { id: data.subjectId }, columns: { name: true, isActive: true } }),
    db.query.teachers.findFirst({
      where: { id: data.teacherId },
      columns: { name: true },
      with: { user: { columns: { isActive: true } } },
    }),
  ]);
  if (!semester) return { error: fieldError("semesterId", "Semester tidak ditemukan.", formData) };
  if (!cls) return { error: fieldError("classId", "Kelas tidak ditemukan.", formData) };
  if (cls.academicYearId !== semester.academicYearId) {
    return {
      error: fieldError(
        "classId",
        `Kelas ${cls.name} bukan kelas tahun ajaran ${semester.academicYear.name}. Pilih kelas dari tahun ajaran semester ini.`,
        formData,
      ),
    };
  }
  // Mapel/guru yang sudah nonaktif tetap boleh dipertahankan di jadwal lama, tetapi tidak boleh dipilih baru.
  if (!subject || (!subject.isActive && keep.subjectId !== data.subjectId)) {
    return { error: fieldError("subjectId", "Mapel tidak ditemukan atau sudah nonaktif.", formData) };
  }
  if (!teacher || (!teacher.user.isActive && keep.teacherId !== data.teacherId)) {
    return { error: fieldError("teacherId", "Guru tidak ditemukan atau akunnya nonaktif.", formData) };
  }
  return { semester, cls, subject, teacher };
}

export function describeSchedule(subject: string, cls: string, day: number, start: string, end: string) {
  return `${subject} ${cls}, ${DAY_LABELS[day]} ${start}-${end}`;
}

/** Pilihan untuk form jadwal (I4-07). */
export async function getScheduleFormData({ subjectId, teacherId }: { subjectId?: number; teacherId?: number } = {}) {
  const [semesters, classes, subjects, teachers] = await Promise.all([
    getSemesters(),
    db.query.classes.findMany({ columns: { id: true, name: true, grade: true, academicYearId: true } }),
    getSubjectOptions(subjectId),
    getTeacherOptions(),
  ]);
  const current = pickCurrent(semesters, schoolNow().date);

  const semesterChoices: SemesterChoice[] = semesters.map((s) => ({
    value: s.id,
    label: s.id === current?.id ? `${semesterLabel(s)} (berjalan)` : semesterLabel(s),
    yearId: s.academicYearId,
  }));

  // Kelas per tahun ajaran, dikelompokkan per tingkat.
  const classesByYear: Record<number, ClassGroup[]> = {};
  for (const c of classes.sort(compareClasses)) {
    const groups = (classesByYear[c.academicYearId] ??= []);
    const label = `Kelas ${gradeLabel(c.grade)}`;
    let group = groups.find((g) => g.label === label);
    if (!group) groups.push((group = { label, options: [] }));
    group.options.push({ value: c.id, label: c.name });
  }

  // Guru nonaktif tidak ada di pilihan; tetap tampilkan guru jadwal yang sedang diubah.
  let teacherOptions = teachers;
  if (teacherId && !teachers.some((t) => t.value === teacherId)) {
    const teacher = await db.query.teachers.findFirst({ where: { id: teacherId }, columns: { name: true } });
    if (teacher) teacherOptions = [{ value: teacherId, label: `${teacher.name} (nonaktif)` }, ...teachers];
  }

  return { semesters: semesterChoices, currentSemesterId: current?.id, classesByYear, subjects, teachers: teacherOptions };
}

/** Rencana salin jadwal (I4-07): dipakai halaman pratinjau dan action-nya, supaya hasilnya sama. */
export async function buildCopyPlan(targetId: number, sourceId: number) {
  if (targetId === sourceId) return { error: "Semester sumber dan tujuan tidak boleh sama." } as const;
  const [target, source] = await Promise.all([
    db.query.semesters.findFirst({ where: { id: targetId }, with: { academicYear: { columns: { id: true, name: true } } } }),
    db.query.semesters.findFirst({ where: { id: sourceId }, with: { academicYear: { columns: { id: true, name: true } } } }),
  ]);
  if (!target || !source) return { error: "Semester tidak ditemukan." } as const;

  const [sources, existing, targetClasses] = await Promise.all([
    db.query.schedules.findMany({
      where: { semesterId: sourceId, isActive: true },
      with: {
        class: { columns: { name: true } },
        subject: { columns: { name: true, isActive: true } },
        teacher: { columns: { name: true }, with: { user: { columns: { isActive: true } } } },
      },
    }),
    db.query.schedules.findMany({ where: { semesterId: targetId, isActive: true } }),
    db.query.classes.findMany({ where: { academicYearId: target.academicYearId }, columns: { id: true, name: true } }),
  ]);
  const copySources: CopySource[] = sources.map((s) => ({
    id: s.id,
    classId: s.classId,
    className: s.class.name,
    subjectId: s.subjectId,
    subjectName: s.subject.name,
    subjectActive: s.subject.isActive,
    teacherId: s.teacherId,
    teacherName: s.teacher.name,
    teacherActive: s.teacher.user.isActive,
    day: s.day,
    start: dateToTime(s.startTime),
    end: dateToTime(s.endTime),
  }));
  const result = planScheduleCopy(copySources, {
    sameYear: target.academicYearId === source.academicYearId,
    targetClasses,
    existing: existing.map((e) => ({ ...e, start: dateToTime(e.startTime), end: dateToTime(e.endTime) })),
  });
  return { target, source, result, sources: new Map(copySources.map((s) => [s.id, s])) };
}
