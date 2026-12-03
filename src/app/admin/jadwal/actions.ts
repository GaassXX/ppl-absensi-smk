"use server";

// Jadwal pelajaran per semester (FR-03, D-07, I4-07).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { semesterLabel } from "@/lib/academic";
import { DAY_LABELS, dateToTime, timeToDate } from "@/lib/schedule-time";
import { findClash, slotLabel } from "@/lib/schedule-plan";
import { scheduleSchema } from "@/lib/validation/master-data";
import { buildCopyPlan } from "./copy-plan";

function readForm(formData: FormData) {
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

function revalidateSchedules() {
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
  revalidatePath("/siswa", "layout");
}

const SCHEDULE_INCLUDE = {
  class: { select: { name: true } },
  subject: { select: { name: true } },
  teacher: { select: { name: true } },
} as const;

/** Jadwal aktif lain di semester yang sama yang bentrok (guru atau kelas sama, jam beririsan). */
async function clashMessage(input: { semesterId: number; classId: number; teacherId: number; subjectId: number; day: number; startTime: string; endTime: string }, exceptId?: number) {
  const others = await prisma.schedule.findMany({
    where: { semesterId: input.semesterId, isActive: true, day: input.day, id: exceptId ? { not: exceptId } : undefined },
    include: SCHEDULE_INCLUDE,
  });
  const slots = others.map((o) => ({ ...o, start: dateToTime(o.startTime), end: dateToTime(o.endTime) }));
  const clash = findClash({ ...input, start: input.startTime, end: input.endTime }, slots);
  if (!clash) return null;
  return clash.teacherId === input.teacherId
    ? `Bentrok dengan jadwal ${clash.teacher.name} di ${clash.class.name} (${clash.subject.name}, ${slotLabel(clash)}).`
    : `Kelas ${clash.class.name} sudah ada pelajaran ${clash.subject.name} pada ${slotLabel(clash)}.`;
}

/** Memeriksa semester, kelas (harus di tahun ajaran semester itu), mapel aktif, dan guru aktif. */
async function checkReferences(
  data: { semesterId: number; classId: number; subjectId: number; teacherId: number },
  formData: FormData,
  keep: { subjectId?: number; teacherId?: number } = {},
) {
  const [semester, cls, subject, teacher] = await Promise.all([
    prisma.semester.findUnique({ where: { id: data.semesterId }, include: { academicYear: { select: { name: true } } } }),
    prisma.schoolClass.findUnique({ where: { id: data.classId }, select: { name: true, academicYearId: true } }),
    prisma.subject.findUnique({ where: { id: data.subjectId }, select: { name: true, isActive: true } }),
    prisma.teacher.findUnique({ where: { id: data.teacherId }, select: { name: true, user: { select: { isActive: true } } } }),
  ]);
  if (!semester) return { error: fieldError("semesterId", "Semester tidak ditemukan.", formData) };
  if (!cls) return { error: fieldError("classId", "Kelas tidak ditemukan.", formData) };
  if (cls.academicYearId !== semester.academicYearId) {
    return { error: fieldError("classId", `Kelas ${cls.name} bukan kelas tahun ajaran ${semester.academicYear.name}. Pilih kelas dari tahun ajaran semester ini.`, formData) };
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

function describe(subject: string, cls: string, day: number, start: string, end: string) {
  return `${subject} ${cls}, ${DAY_LABELS[day]} ${start}-${end}`;
}

export async function createSchedule(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = scheduleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  const refs = await checkReferences(data, formData);
  if ("error" in refs) return refs.error!;
  const clash = await clashMessage(data);
  if (clash) return fieldError("startTime", clash, formData);

  const schedule = await prisma.schedule.create({
    data: {
      semesterId: data.semesterId,
      classId: data.classId,
      subjectId: data.subjectId,
      teacherId: data.teacherId,
      day: data.day,
      startTime: timeToDate(data.startTime),
      endTime: timeToDate(data.endTime),
    },
  });
  const text = describe(refs.subject.name, refs.cls.name, data.day, data.startTime, data.endTime);
  await logAudit({ userId: admin.id, action: "SCHEDULE_CREATE", entity: "schedules", entityId: schedule.id, detail: { ...data, text } });

  await setFlash(`Jadwal ${text} (${refs.teacher.name}) disimpan untuk ${semesterLabel(refs.semester)}.`);
  revalidateSchedules();
  // Kembali ke jadwal kelas itu agar jadwal berikutnya untuk kelas yang sama cepat ditambahkan.
  redirect(`/admin/jadwal?semester=${data.semesterId}&kelas=${encodeURIComponent(refs.cls.name)}`);
}

export async function updateSchedule(scheduleId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.schedule.findUnique({ where: { id: scheduleId }, include: { ...SCHEDULE_INCLUDE, _count: { select: { sessions: true } } } });
  if (!existing) return { message: "Jadwal tidak ditemukan." };

  const parsed = scheduleSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  // Jadwal yang sudah dipakai sesi: semester, kelas, dan mapel dikunci agar riwayat sesi tetap benar.
  if (
    existing._count.sessions > 0 &&
    (data.semesterId !== existing.semesterId || data.classId !== existing.classId || data.subjectId !== existing.subjectId)
  ) {
    return { message: "Semester, kelas, dan mapel jadwal ini terkunci karena sudah dipakai sesi absensi. Nonaktifkan jadwal ini lalu buat jadwal baru." };
  }
  const refs = await checkReferences(data, formData, { subjectId: existing.subjectId, teacherId: existing.teacherId });
  if ("error" in refs) return refs.error!;
  if (existing.isActive) {
    const clash = await clashMessage(data, scheduleId);
    if (clash) return fieldError("startTime", clash, formData);
  }

  await prisma.schedule.update({
    where: { id: scheduleId },
    data: {
      semesterId: data.semesterId,
      classId: data.classId,
      subjectId: data.subjectId,
      teacherId: data.teacherId,
      day: data.day,
      startTime: timeToDate(data.startTime),
      endTime: timeToDate(data.endTime),
    },
  });
  const text = describe(refs.subject.name, refs.cls.name, data.day, data.startTime, data.endTime);
  await logAudit({
    userId: admin.id,
    action: "SCHEDULE_UPDATE",
    entity: "schedules",
    entityId: scheduleId,
    detail: {
      before: describe(existing.subject.name, existing.class.name, existing.day, dateToTime(existing.startTime), dateToTime(existing.endTime)),
      beforeTeacher: existing.teacher.name,
      after: text,
      afterTeacher: refs.teacher.name,
    },
  });

  await setFlash(`Jadwal ${text} (${refs.teacher.name}) disimpan.`);
  revalidateSchedules();
  redirect(`/admin/jadwal?semester=${data.semesterId}&kelas=${encodeURIComponent(refs.cls.name)}`);
}

/** Jadwal yang belum pernah dipakai sesi boleh dihapus; yang sudah dipakai hanya bisa dinonaktifkan. */
export async function deleteSchedule(scheduleId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.schedule.findUnique({ where: { id: scheduleId }, include: { ...SCHEDULE_INCLUDE, _count: { select: { sessions: true } } } });
  if (!existing) return { message: "Jadwal tidak ditemukan." };
  if (existing._count.sessions > 0) {
    return { message: `Jadwal ini sudah dipakai di ${existing._count.sessions} sesi absensi, jadi hanya bisa dinonaktifkan.` };
  }

  const text = describe(existing.subject.name, existing.class.name, existing.day, dateToTime(existing.startTime), dateToTime(existing.endTime));
  await prisma.schedule.delete({ where: { id: scheduleId } });
  await logAudit({ userId: admin.id, action: "SCHEDULE_DELETE", entity: "schedules", entityId: scheduleId, detail: { text, teacher: existing.teacher.name } });

  await setFlash(`Jadwal ${text} dihapus.`);
  revalidateSchedules();
  redirect(`/admin/jadwal?semester=${existing.semesterId}&kelas=${encodeURIComponent(existing.class.name)}`);
}

/** Menonaktifkan atau mengaktifkan lagi jadwal. Jadwal nonaktif tidak muncul di beranda guru dan siswa. */
export async function setScheduleActive(scheduleId: number, active: boolean): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.schedule.findUnique({ where: { id: scheduleId }, include: SCHEDULE_INCLUDE });
  if (!existing) return { message: "Jadwal tidak ditemukan." };
  const start = dateToTime(existing.startTime);
  const end = dateToTime(existing.endTime);
  if (active) {
    const clash = await clashMessage({ ...existing, startTime: start, endTime: end }, scheduleId);
    if (clash) return { message: `Tidak bisa diaktifkan: ${clash}` };
  }

  await prisma.schedule.update({ where: { id: scheduleId }, data: { isActive: active } });
  const text = describe(existing.subject.name, existing.class.name, existing.day, start, end);
  await logAudit({ userId: admin.id, action: active ? "SCHEDULE_ACTIVATE" : "SCHEDULE_DEACTIVATE", entity: "schedules", entityId: scheduleId, detail: { text } });
  // Tombolnya berganti setelah berhasil, jadi pesan disampaikan lewat flash di daftar jadwal.
  await setFlash(
    active
      ? `Jadwal ${text} aktif lagi.`
      : `Jadwal ${text} dinonaktifkan. Jadwal ini tidak muncul lagi di beranda guru dan siswa; riwayat sesinya tetap tersimpan.`,
  );
  revalidateSchedules();
  redirect(`/admin/jadwal?semester=${existing.semesterId}&kelas=${encodeURIComponent(existing.class.name)}`);
}

/** Menyalin jadwal aktif dari semester lain (I4-07). Rencana yang sama ditampilkan di pratinjau. */
export async function copySchedules(targetId: number, sourceId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const plan = await buildCopyPlan(targetId, sourceId);
  if ("error" in plan) return { message: plan.error };
  const { target, source, result } = plan;
  if (result.create.length === 0) return { message: "Tidak ada jadwal yang bisa disalin. Lihat alasannya di tabel pratinjau." };

  await prisma.schedule.createMany({
    data: result.create.map((c) => ({
      semesterId: target.id,
      classId: c.classId,
      subjectId: c.subjectId,
      teacherId: c.teacherId,
      day: c.day,
      startTime: timeToDate(c.start),
      endTime: timeToDate(c.end),
    })),
  });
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

  const skipped = result.skipped.length ? `\n${result.skipped.length} jadwal tidak disalin; alasannya tercatat di audit log dan terlihat di pratinjau sebelumnya.` : "";
  await setFlash(`${result.create.length} jadwal disalin dari ${semesterLabel(source)} ke ${semesterLabel(target)}.${skipped}`);
  revalidateSchedules();
  redirect(`/admin/jadwal?semester=${target.id}`);
}
