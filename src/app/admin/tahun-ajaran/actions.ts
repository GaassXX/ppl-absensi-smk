"use server";

// I4-02: tahun ajaran dan kedua semesternya.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, fieldErrors, invalidForm, type FormState } from "@/lib/forms";
import { academicYearName, dbDate, formatDay, formatDayRange, isoDate, startYearOf } from "@/lib/academic";
import { academicYearCreateSchema, yearDateIssues, yearDatesSchema, type YearDates } from "@/lib/validation/academic";

function readForm(formData: FormData) {
  return {
    startYear: formData.get("startYear"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    sem1Start: formData.get("sem1Start"),
    sem1End: formData.get("sem1End"),
    sem2Start: formData.get("sem2Start"),
    sem2End: formData.get("sem2End"),
  };
}

/** Tahun ajaran lain yang rentangnya beririsan. */
function findOverlap(v: YearDates, exceptId?: number) {
  return prisma.academicYear.findFirst({
    where: { id: exceptId ? { not: exceptId } : undefined, startDate: { lte: dbDate(v.endDate) }, endDate: { gte: dbDate(v.startDate) } },
    select: { name: true, startDate: true, endDate: true },
  });
}

function overlapMessage(other: { name: string; startDate: Date; endDate: Date }) {
  return `Bentrok dengan tahun ajaran ${other.name} (${formatDayRange(other.startDate, other.endDate)}). Rentang tahun ajaran tidak boleh tumpang tindih.`;
}

function semesterData(v: YearDates) {
  return [
    { number: 1, startDate: dbDate(v.sem1Start), endDate: dbDate(v.sem1End) },
    { number: 2, startDate: dbDate(v.sem2Start), endDate: dbDate(v.sem2End) },
  ];
}

function summary(v: YearDates) {
  return `Semester Ganjil ${formatDayRange(v.sem1Start, v.sem1End)}, Semester Genap ${formatDayRange(v.sem2Start, v.sem2End)}.`;
}

export async function createAcademicYear(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = academicYearCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;
  const name = academicYearName(v.startYear);

  const overlap = await findOverlap(v);
  if (overlap) return fieldError("startDate", overlapMessage(overlap), formData);

  let year;
  try {
    year = await prisma.academicYear.create({
      data: { name, startDate: dbDate(v.startDate), endDate: dbDate(v.endDate), semesters: { create: semesterData(v) } },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fieldError("startYear", `Tahun ajaran ${name} sudah ada.`, formData);
    }
    throw error;
  }

  await logAudit({ userId: admin.id, action: "ACADEMIC_YEAR_CREATE", entity: "academic_years", entityId: year.id, detail: { name, ...v } });
  await setFlash(`Tahun ajaran ${name} ditambahkan. ${summary(v)}\nLangkah berikutnya: tambahkan kelas untuk tahun ajaran ini.`);
  revalidatePath("/admin", "layout");
  redirect("/admin/tahun-ajaran");
}

export async function updateAcademicYear(yearId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.academicYear.findUnique({ where: { id: yearId }, include: { semesters: true } });
  if (!existing) return { message: "Tahun ajaran tidak ditemukan." };
  const startYear = startYearOf(existing.name);
  if (startYear === null) return { message: "Nama tahun ajaran tidak valid." };

  const parsed = yearDatesSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;
  const issues: [string, string][] = yearDateIssues(startYear, v);

  // Sesi yang sudah dibuka harus tetap berada di dalam semesternya.
  for (const semester of existing.semesters) {
    const [from, to] = semester.number === 1 ? [v.sem1Start, v.sem1End] : [v.sem2Start, v.sem2End];
    const used = await prisma.attendanceSession.aggregate({
      where: { schedule: { semesterId: semester.id } },
      _min: { sessionDate: true },
      _max: { sessionDate: true },
    });
    const first = used._min.sessionDate;
    const last = used._max.sessionDate;
    if (first && isoDate(first) < from) {
      issues.push([`sem${semester.number}Start`, `Sudah ada sesi pelajaran semester ini pada ${formatDay(first)}, jadi semester paling lambat dimulai tanggal itu.`]);
    }
    if (last && isoDate(last) > to) {
      issues.push([`sem${semester.number}End`, `Sudah ada sesi pelajaran semester ini pada ${formatDay(last)}, jadi semester paling cepat selesai tanggal itu.`]);
    }
  }
  if (issues.length) return fieldErrors(issues, formData);

  const overlap = await findOverlap(v, yearId);
  if (overlap) return fieldError("startDate", overlapMessage(overlap), formData);

  await prisma.$transaction(async (tx) => {
    await tx.academicYear.update({ where: { id: yearId }, data: { startDate: dbDate(v.startDate), endDate: dbDate(v.endDate) } });
    for (const s of semesterData(v)) {
      await tx.semester.upsert({
        where: { academicYearId_number: { academicYearId: yearId, number: s.number } },
        create: { academicYearId: yearId, ...s },
        update: { startDate: s.startDate, endDate: s.endDate },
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
        semesters: existing.semesters.map((s) => ({ number: s.number, startDate: isoDate(s.startDate), endDate: isoDate(s.endDate) })),
      },
      after: v,
    },
  });
  await setFlash(`Tahun ajaran ${existing.name} disimpan. ${summary(v)}`);
  revalidatePath("/admin", "layout");
  redirect("/admin/tahun-ajaran");
}

export async function deleteAcademicYear(yearId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const year = await prisma.academicYear.findUnique({ where: { id: yearId }, include: { _count: { select: { classes: true } } } });
  if (!year) return { message: "Tahun ajaran tidak ditemukan." };
  const schedules = await prisma.schedule.count({ where: { semester: { academicYearId: yearId } } });
  if (year._count.classes > 0 || schedules > 0) {
    return { message: `Tahun ajaran ${year.name} sudah punya ${year._count.classes} kelas dan ${schedules} jadwal, jadi tidak bisa dihapus.` };
  }

  await prisma.academicYear.delete({ where: { id: yearId } });
  await logAudit({ userId: admin.id, action: "ACADEMIC_YEAR_DELETE", entity: "academic_years", entityId: yearId, detail: { name: year.name } });
  await setFlash(`Tahun ajaran ${year.name} dihapus.`);
  revalidatePath("/admin", "layout");
  redirect("/admin/tahun-ajaran");
}
