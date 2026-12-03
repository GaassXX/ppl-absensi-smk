"use server";

// I4-03: kelas (rombel) per tahun ajaran dan wali kelasnya. Menggantikan halaman Wali Kelas (MD-03).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { classNameFor, classNameKey, compareClasses } from "@/lib/academic";
import { classBulkSchema, classSchema } from "@/lib/validation/academic";

function readForm(formData: FormData) {
  return {
    academicYearId: formData.get("academicYearId"),
    grade: formData.get("grade"),
    majorId: formData.get("majorId"),
    section: formData.get("section"),
    name: formData.get("name"),
    homeroomTeacherId: formData.get("homeroomTeacherId"),
  };
}

function revalidateClasses() {
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
}

type ClassInput = z.infer<typeof classSchema>;

/** Memeriksa tahun ajaran, jurusan, guru, dan nama kelas yang sama di tahun ajaran itu. */
async function checkClass(v: ClassInput, formData: FormData, exceptId?: number) {
  const [year, major, teacher, sameYear] = await Promise.all([
    prisma.academicYear.findUnique({ where: { id: v.academicYearId }, select: { id: true, name: true } }),
    prisma.major.findUnique({ where: { id: v.majorId }, select: { code: true } }),
    v.homeroomTeacherId
      ? prisma.teacher.findFirst({ where: { id: v.homeroomTeacherId, user: { isActive: true } }, select: { name: true } })
      : Promise.resolve(null),
    prisma.schoolClass.findMany({ where: { academicYearId: v.academicYearId }, select: { id: true, name: true, grade: true, majorId: true, section: true } }),
  ]);
  if (!year) return { error: fieldError("academicYearId", "Tahun ajaran tidak ditemukan.", formData) };
  if (!major) return { error: fieldError("majorId", "Jurusan tidak ditemukan.", formData) };
  if (v.homeroomTeacherId && !teacher) return { error: fieldError("homeroomTeacherId", "Guru tidak ditemukan atau sudah nonaktif.", formData) };

  const others = sameYear.filter((c) => c.id !== exceptId);
  const duplicate = others.find((c) => classNameKey(c.name) === classNameKey(v.name));
  if (duplicate) {
    // Usulkan nomor rombel yang belum dipakai untuk tingkat dan jurusan yang sama.
    const used = others.filter((c) => c.grade === v.grade && c.majorId === v.majorId).map((c) => c.section);
    const next = used.length ? Math.max(...used) + 1 : 1;
    return {
      error: fieldError(
        "name",
        `Kelas ${duplicate.name} sudah ada di tahun ajaran ${year.name}. Nomor rombel berikutnya yang belum dipakai: ${next} (${classNameFor(v.grade, major.code, next)}).`,
        formData,
      ),
    };
  }
  return { year, teacher };
}

export async function createClass(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = classSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;
  const checked = await checkClass(v, formData);
  if ("error" in checked) return checked.error!;

  const cls = await prisma.schoolClass.create({
    data: {
      academicYearId: v.academicYearId,
      grade: v.grade,
      majorId: v.majorId,
      section: v.section,
      name: v.name,
      homeroomTeacherId: v.homeroomTeacherId ?? null,
    },
  });
  await logAudit({ userId: admin.id, action: "CLASS_CREATE", entity: "classes", entityId: cls.id, detail: { ...v, academicYear: checked.year.name } });

  await setFlash(
    `Kelas ${v.name} (tahun ajaran ${checked.year.name}) ditambahkan${checked.teacher ? ` dengan wali kelas ${checked.teacher.name}` : ", belum ada wali kelas"}.`,
  );
  revalidateClasses();
  // Dibuka dari halaman Kenaikan kelas: kembali ke kelas asal yang sedang diproses.
  const back = /^kenaikan:(\d+)$/.exec(String(formData.get("returnTo") ?? ""));
  if (back) redirect(`/admin/kelas/kenaikan/${back[1]}?ke=${v.academicYearId}`);
  redirect(`/admin/kelas?tahun=${v.academicYearId}`);
}

export async function updateClass(classId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.schoolClass.findUnique({
    where: { id: classId },
    include: { _count: { select: { enrollments: true, schedules: true, events: true } }, homeroomTeacher: { select: { name: true } } },
  });
  if (!existing) return { message: "Kelas tidak ditemukan." };

  const parsed = classSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;
  const used = existing._count.enrollments + existing._count.schedules + existing._count.events > 0;
  if (used && v.academicYearId !== existing.academicYearId) {
    return fieldError("academicYearId", "Kelas yang sudah punya siswa, jadwal, atau kegiatan tidak bisa dipindah ke tahun ajaran lain.", formData);
  }
  const checked = await checkClass(v, formData, classId);
  if ("error" in checked) return checked.error!;

  await prisma.schoolClass.update({
    where: { id: classId },
    data: {
      academicYearId: v.academicYearId,
      grade: v.grade,
      majorId: v.majorId,
      section: v.section,
      name: v.name,
      homeroomTeacherId: v.homeroomTeacherId ?? null,
    },
  });
  await logAudit({
    userId: admin.id,
    action: "CLASS_UPDATE",
    entity: "classes",
    entityId: classId,
    detail: {
      before: { name: existing.name, grade: existing.grade, majorId: existing.majorId, section: existing.section, homeroom: existing.homeroomTeacher?.name ?? null },
      after: { name: v.name, grade: v.grade, majorId: v.majorId, section: v.section, homeroom: checked.teacher?.name ?? null },
    },
  });

  await setFlash(`Kelas ${v.name} disimpan${checked.teacher ? `, wali kelas ${checked.teacher.name}` : ", belum ada wali kelas"}.`);
  revalidateClasses();
  redirect(`/admin/kelas?tahun=${v.academicYearId}`);
}

export async function deleteClass(classId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const cls = await prisma.schoolClass.findUnique({
    where: { id: classId },
    include: { _count: { select: { enrollments: true, schedules: true, events: true } }, academicYear: { select: { name: true } } },
  });
  if (!cls) return { message: "Kelas tidak ditemukan." };
  const { enrollments, schedules, events } = cls._count;
  if (enrollments + schedules + events > 0) {
    return {
      message: `Kelas ${cls.name} tidak bisa dihapus karena sudah punya ${enrollments} riwayat siswa, ${schedules} jadwal, dan ${events} kegiatan kalender.`,
    };
  }

  await prisma.schoolClass.delete({ where: { id: classId } });
  await logAudit({ userId: admin.id, action: "CLASS_DELETE", entity: "classes", entityId: classId, detail: { name: cls.name, academicYear: cls.academicYear.name } });
  await setFlash(`Kelas ${cls.name} (tahun ajaran ${cls.academicYear.name}) dihapus.`);
  revalidateClasses();
  redirect(`/admin/kelas?tahun=${cls.academicYearId}`);
}

const teacherIdSchema = z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().positive().nullable());

/** Mengatur wali kelas langsung dari daftar kelas, tanpa membuka form kelas. */
export async function setHomeroom(classId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const cls = await prisma.schoolClass.findUnique({
    where: { id: classId },
    select: { id: true, name: true, academicYearId: true, homeroomTeacher: { select: { id: true, name: true } } },
  });
  if (!cls) return { message: "Kelas tidak ditemukan." };
  const parsed = teacherIdSchema.safeParse(formData.get("teacherId"));
  if (!parsed.success) return { message: "Pilihan guru tidak valid." };
  const teacherId = parsed.data;
  if ((cls.homeroomTeacher?.id ?? null) === teacherId) return { success: true, message: "Tidak ada perubahan." };

  let teacher: { name: string } | null = null;
  if (teacherId !== null) {
    teacher = await prisma.teacher.findFirst({ where: { id: teacherId, user: { isActive: true } }, select: { name: true } });
    if (!teacher) return { message: "Guru tidak ditemukan atau sudah nonaktif." };
  }

  await prisma.schoolClass.update({ where: { id: classId }, data: { homeroomTeacherId: teacherId } });
  await logAudit({
    userId: admin.id,
    action: teacherId === null ? "HOMEROOM_UNSET" : "HOMEROOM_SET",
    entity: "classes",
    entityId: classId,
    detail: { className: cls.name, before: cls.homeroomTeacher?.name ?? null, after: teacher?.name ?? null },
  });
  revalidateClasses();

  if (!teacher) return { success: true, message: `Wali kelas ${cls.name} dikosongkan.` };
  // Satu guru boleh mewalikan lebih dari satu kelas, tetapi beri tahu agar tidak terjadi tanpa sengaja.
  const others = await prisma.schoolClass.findMany({
    where: { academicYearId: cls.academicYearId, homeroomTeacherId: teacherId, id: { not: classId } },
    select: { name: true },
  });
  const note = others.length ? ` ${teacher.name} juga wali kelas ${others.map((c) => c.name).join(", ")}.` : "";
  return { success: true, message: `Wali kelas ${cls.name} disimpan: ${teacher.name}.${note}` };
}

export async function createClassesBulk(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = classBulkSchema.safeParse({
    academicYearId: formData.get("academicYearId"),
    grade: formData.get("grade"),
    majorId: formData.get("majorId"),
    count: formData.get("count"),
  });
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const v = parsed.data;

  const [year, major, existing] = await Promise.all([
    prisma.academicYear.findUnique({ where: { id: v.academicYearId }, select: { name: true } }),
    prisma.major.findUnique({ where: { id: v.majorId }, select: { code: true } }),
    prisma.schoolClass.findMany({ where: { academicYearId: v.academicYearId }, select: { name: true } }),
  ]);
  if (!year) return fieldError("academicYearId", "Tahun ajaran tidak ditemukan.", formData);
  if (!major) return fieldError("majorId", "Jurusan tidak ditemukan.", formData);

  const taken = new Set(existing.map((c) => classNameKey(c.name)));
  const planned = Array.from({ length: v.count }, (_, i) => ({ section: i + 1, name: classNameFor(v.grade, major.code, i + 1) }));
  const toCreate = planned.filter((c) => !taken.has(classNameKey(c.name)));
  const skipped = planned.filter((c) => taken.has(classNameKey(c.name)));
  if (toCreate.length === 0) {
    return fieldError("count", `Semua kelas (${planned.map((c) => c.name).join(", ")}) sudah ada di tahun ajaran ${year.name}.`, formData);
  }

  try {
    await prisma.schoolClass.createMany({
      data: toCreate.map((c) => ({ academicYearId: v.academicYearId, grade: v.grade, majorId: v.majorId, section: c.section, name: c.name })),
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { message: "Sebagian kelas baru saja ditambahkan oleh pengguna lain. Muat ulang halaman lalu coba lagi." };
    }
    throw error;
  }
  await logAudit({
    userId: admin.id,
    action: "CLASS_BULK_CREATE",
    entity: "classes",
    detail: { academicYear: year.name, created: toCreate.map((c) => c.name), skipped: skipped.map((c) => c.name) },
  });

  const skippedNote = skipped.length ? `\n${skipped.map((c) => c.name).join(", ")} sudah ada sehingga dilewati.` : "";
  await setFlash(`${toCreate.length} kelas ditambahkan ke tahun ajaran ${year.name}: ${toCreate.map((c) => c.name).join(", ")}.${skippedNote}`);
  revalidateClasses();
  redirect(`/admin/kelas?tahun=${v.academicYearId}`);
}

/**
 * Menyalin daftar kelas (nama, tingkat, jurusan, rombel) dari tahun ajaran lain, tanpa siswa dan
 * wali kelas. Dipakai di awal tahun ajaran sebelum kenaikan kelas (I4-06).
 */
/** Menyalin daftar kelas (tanpa siswa dan wali kelas). `returnTo` = "kenaikan" jika dipanggil dari halaman Kenaikan kelas. */
export async function copyClassesFromYear(targetYearId: number, sourceYearId: number, returnTo?: "kenaikan"): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const [target, source] = await Promise.all([
    prisma.academicYear.findUnique({ where: { id: targetYearId }, select: { name: true, classes: { select: { name: true } } } }),
    prisma.academicYear.findUnique({
      where: { id: sourceYearId },
      select: { name: true, classes: { select: { name: true, grade: true, majorId: true, section: true } } },
    }),
  ]);
  if (!target || !source) return { message: "Tahun ajaran tidak ditemukan." };

  const taken = new Set(target.classes.map((c) => classNameKey(c.name)));
  const toCreate = source.classes.filter((c) => !taken.has(classNameKey(c.name))).sort(compareClasses);
  if (toCreate.length === 0) return { message: `Semua kelas ${source.name} sudah ada di ${target.name}.` };

  await prisma.schoolClass.createMany({
    data: toCreate.map((c) => ({ academicYearId: targetYearId, grade: c.grade, majorId: c.majorId, section: c.section, name: c.name })),
  });
  await logAudit({
    userId: admin.id,
    action: "CLASS_COPY",
    entity: "classes",
    detail: { from: source.name, to: target.name, created: toCreate.map((c) => c.name) },
  });

  revalidateClasses();
  if (returnTo === "kenaikan") {
    await setFlash(`${toCreate.length} kelas disalin dari ${source.name} ke ${target.name}. Sekarang naikkan siswa per kelas.`);
    redirect(`/admin/kelas/kenaikan?dari=${sourceYearId}&ke=${targetYearId}`);
  }
  await setFlash(
    `${toCreate.length} kelas disalin dari ${source.name} ke ${target.name}. Langkah berikutnya: atur wali kelasnya, lalu naikkan siswa lewat Kenaikan kelas.`,
  );
  redirect(`/admin/kelas?tahun=${targetYearId}`);
}
