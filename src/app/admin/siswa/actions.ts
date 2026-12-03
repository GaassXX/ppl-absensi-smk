"use server";

// Data siswa (FR-02) dan riwayat kelasnya (I4-05).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/password";
import { setFlash } from "@/lib/flash";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { dbDate, formatDay, formatDayRange, isoDate, rangeCovers } from "@/lib/academic";
import { joinDateFor, planExit, planMove } from "@/lib/enrollment";
import { getCurrentAcademicYear } from "@/lib/queries/academic";
import { schoolNow } from "@/lib/attendance/server";
import {
  STUDENT_STATUS_LABEL,
  studentCreateSchema,
  studentExitSchema,
  studentMoveSchema,
  studentUpdateSchema,
} from "@/lib/validation/master-data";

function readForm(formData: FormData) {
  return {
    nis: formData.get("nis"),
    nisn: formData.get("nisn"),
    name: formData.get("name"),
    gender: formData.get("gender"),
    entryYear: formData.get("entryYear"),
    classId: formData.get("classId"),
    parentId: formData.get("parentId"),
    password: formData.get("password"),
  };
}

function revalidateStudents() {
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
}

/** NIS dipakai juga sebagai username, jadi harus unik di kedua tabel. */
async function nisTaken(nis: string, exceptStudentId?: number) {
  const [student, user] = await Promise.all([
    prisma.student.findUnique({ where: { nis }, select: { id: true } }),
    prisma.user.findUnique({ where: { username: nis }, select: { student: { select: { id: true } } } }),
  ]);
  if (student && student.id !== exceptStudentId) return true;
  if (user && (exceptStudentId === undefined || user.student?.id !== exceptStudentId)) return true;
  return false;
}

async function nisnOwner(nisn: string | undefined, exceptStudentId?: number) {
  if (!nisn) return null;
  const owner = await prisma.student.findUnique({ where: { nisn }, select: { id: true, name: true } });
  return owner && owner.id !== exceptStudentId ? owner : null;
}

async function parentExists(parentId: number | undefined) {
  if (!parentId) return true;
  return !!(await prisma.parent.findUnique({ where: { id: parentId }, select: { id: true } }));
}

/** Tujuan setelah simpan: daftar siswa kelas itu jika kelasnya di tahun ajaran berjalan. */
async function listHref(cls: { name: string; academicYearId: number }) {
  const current = await getCurrentAcademicYear();
  return current?.id === cls.academicYearId ? `/admin/siswa?kelas=${encodeURIComponent(cls.name)}` : `/admin/siswa?tahun=${cls.academicYearId}`;
}

export async function createStudent(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = studentCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  if (await nisTaken(data.nis)) return fieldError("nis", "NIS sudah terdaftar.", formData);
  const nisnUsed = await nisnOwner(data.nisn);
  if (nisnUsed) return fieldError("nisn", `NISN sudah dipakai ${nisnUsed.name}.`, formData);
  if (!(await parentExists(data.parentId))) return fieldError("parentId", "Orang tua tidak ditemukan.", formData);

  const cls = await prisma.schoolClass.findUnique({
    where: { id: data.classId },
    select: { id: true, name: true, academicYearId: true, academicYear: { select: { name: true, startDate: true, endDate: true } } },
  });
  if (!cls) return fieldError("classId", "Kelas tidak ditemukan.", formData);
  const joinedAt = joinDateFor(cls.academicYear, schoolNow().date);
  if (!joinedAt) return fieldError("classId", `Tahun ajaran ${cls.academicYear.name} sudah selesai. Pilih kelas tahun ajaran berjalan.`, formData);

  // Tanpa password dari admin, password awal = NIS dan wajib diganti saat login pertama (sama dengan impor).
  const initialPassword = data.password ?? data.nis;
  const student = await prisma.student.create({
    data: {
      nis: data.nis,
      nisn: data.nisn ?? null,
      name: data.name,
      gender: data.gender ?? null,
      entryYear: data.entryYear ?? null,
      parent: data.parentId ? { connect: { id: data.parentId } } : undefined,
      user: {
        create: { username: data.nis, role: "STUDENT", passwordHash: await hashPassword(initialPassword), mustChangePassword: !data.password },
      },
      enrollments: { create: { classId: cls.id, joinedAt: dbDate(joinedAt) } },
    },
  });

  await logAudit({
    userId: admin.id,
    action: "STUDENT_CREATE",
    entity: "students",
    entityId: student.id,
    detail: { nis: data.nis, nisn: data.nisn ?? null, name: data.name, className: cls.name, joinedAt, mustChangePassword: !data.password },
  });

  await setFlash(
    `${data.name} (NIS ${data.nis}) ditambahkan ke ${cls.name} mulai ${formatDay(joinedAt)}.` +
      (data.password ? "" : " Password awal = NIS, wajib diganti saat login pertama."),
  );
  revalidateStudents();
  redirect(await listHref(cls));
}

export async function updateStudent(studentId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const existing = await prisma.student.findUnique({ where: { id: studentId } });
  if (!existing) return { message: "Data siswa tidak ditemukan." };

  const parsed = studentUpdateSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const data = parsed.data;

  if (await nisTaken(data.nis, studentId)) return fieldError("nis", "NIS sudah terdaftar.", formData);
  const nisnUsed = await nisnOwner(data.nisn, studentId);
  if (nisnUsed) return fieldError("nisn", `NISN sudah dipakai ${nisnUsed.name}.`, formData);
  if (!(await parentExists(data.parentId))) return fieldError("parentId", "Orang tua tidak ditemukan.", formData);

  const passwordHash = data.password ? await hashPassword(data.password) : undefined;

  await prisma.student.update({
    where: { id: studentId },
    data: {
      nis: data.nis,
      nisn: data.nisn ?? null,
      name: data.name,
      gender: data.gender ?? null,
      entryYear: data.entryYear ?? null,
      parent: data.parentId ? { connect: { id: data.parentId } } : { disconnect: true },
      // Username siswa selalu mengikuti NIS.
      user: { update: { username: data.nis, ...(passwordHash && { passwordHash }) } },
    },
  });

  await logAudit({
    userId: admin.id,
    action: "STUDENT_UPDATE",
    entity: "students",
    entityId: studentId,
    detail: {
      before: { nis: existing.nis, nisn: existing.nisn, name: existing.name, gender: existing.gender, entryYear: existing.entryYear, parentId: existing.parentId },
      after: { nis: data.nis, nisn: data.nisn ?? null, name: data.name, gender: data.gender ?? null, entryYear: data.entryYear ?? null, parentId: data.parentId ?? null },
      passwordReset: !!passwordHash,
    },
  });

  await setFlash(`Data ${data.name} disimpan.${passwordHash ? " Password diganti." : ""}`);
  revalidateStudents();
  redirect(`/admin/siswa/${studentId}`);
}

/** Pindah kelas mulai tanggal tertentu, atau koreksi kelas yang salah input (I4-05). */
export async function moveStudentClass(studentId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = studentMoveSchema.safeParse({ classId: formData.get("classId"), date: formData.get("date") });
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const { classId, date } = parsed.data;

  const [student, cls] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: { name: true, status: true, enrollments: { select: { id: true, classId: true, joinedAt: true, leftAt: true, class: { select: { name: true } } } } },
    }),
    prisma.schoolClass.findUnique({ where: { id: classId }, select: { name: true, academicYear: { select: { name: true, startDate: true, endDate: true } } } }),
  ]);
  if (!student) return { message: "Data siswa tidak ditemukan." };
  if (student.status !== "AKTIF") return { message: `${student.name} berstatus ${STUDENT_STATUS_LABEL[student.status]}. Kembalikan status Aktif lebih dulu.` };
  if (!cls) return fieldError("classId", "Kelas tidak ditemukan.", formData);
  if (!rangeCovers(cls.academicYear, date)) {
    return fieldError(
      "date",
      `${cls.name} adalah kelas tahun ajaran ${cls.academicYear.name} (${formatDayRange(cls.academicYear.startDate, cls.academicYear.endDate)}). Pilih tanggal di dalam rentang itu.`,
      formData,
    );
  }

  const plan = planMove(student.enrollments, date, classId);
  let message: string;
  try {
    if (plan.kind === "same") {
      return fieldError("classId", `${student.name} sudah di ${cls.name} pada ${formatDay(date)}.`, formData);
    } else if (plan.kind === "correct") {
      const old = student.enrollments.find((e) => e.id === plan.enrollmentId)!;
      await prisma.classEnrollment.update({ where: { id: plan.enrollmentId }, data: { classId } });
      message = `Kelas ${student.name} diperbaiki: ${old.class.name} diganti ${cls.name} sejak ${formatDay(old.joinedAt)}.`;
    } else {
      const { close, create } = plan;
      await prisma.$transaction(async (tx) => {
        if (close) await tx.classEnrollment.update({ where: { id: close.id }, data: { leftAt: dbDate(close.leftAt) } });
        await tx.classEnrollment.create({
          data: { studentId, classId, joinedAt: dbDate(create.joinedAt), leftAt: create.leftAt ? dbDate(create.leftAt) : null },
        });
      });
      const old = close ? student.enrollments.find((e) => e.id === close.id) : undefined;
      message = `Mulai ${formatDay(date, { withWeekday: true })}, ${student.name} terdaftar di ${cls.name}.${
        old ? ` Kehadiran sebelum tanggal itu tetap tercatat di ${old.class.name}.` : ""
      }`;
    }
  } catch (error) {
    // Penjaga terakhir dari database: rentang riwayat kelas tidak boleh tumpang tindih.
    if (error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientUnknownRequestError) {
      return fieldError("date", "Tanggal itu bertabrakan dengan riwayat kelas lain. Periksa tabel riwayat kelas di bawah.", formData);
    }
    throw error;
  }

  await logAudit({
    userId: admin.id,
    action: plan.kind === "correct" ? "STUDENT_CLASS_CORRECT" : "STUDENT_MOVE",
    entity: "students",
    entityId: studentId,
    detail: { to: cls.name, date, plan },
  });
  revalidateStudents();
  return { success: true, message };
}

/** Keluar, pindah sekolah, atau lulus: riwayat kelas ditutup dan akun dinonaktifkan dalam satu langkah. */
export async function exitStudent(studentId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const parsed = studentExitSchema.safeParse({ status: formData.get("status"), date: formData.get("date") });
  if (!parsed.success) return invalidForm(parsed.error, formData);
  const { status, date } = parsed.data;

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { name: true, status: true, userId: true, enrollments: { select: { id: true, classId: true, joinedAt: true, leftAt: true } } },
  });
  if (!student) return { message: "Data siswa tidak ditemukan." };
  if (student.status !== "AKTIF") return { message: `${student.name} sudah berstatus ${STUDENT_STATUS_LABEL[student.status]}.` };
  const today = schoolNow().date;
  if (date > today) return fieldError("date", "Tanggal tidak boleh setelah hari ini. Catat setelah siswa benar-benar berhenti bersekolah.", formData);
  const first = student.enrollments.map((e) => isoDate(e.joinedAt)).sort()[0];
  if (first && date < first) return fieldError("date", `Tanggal tidak boleh sebelum ${formatDay(first)}, hari pertama siswa di kelasnya.`, formData);

  const plan = planExit(student.enrollments, date);
  await prisma.$transaction(async (tx) => {
    if (plan.close) await tx.classEnrollment.update({ where: { id: plan.close.id }, data: { leftAt: dbDate(plan.close.leftAt) } });
    if (plan.removeIds.length) await tx.classEnrollment.deleteMany({ where: { id: { in: plan.removeIds } } });
    await tx.student.update({ where: { id: studentId }, data: { status } });
    await tx.user.update({ where: { id: student.userId }, data: { isActive: false } });
  });

  await logAudit({ userId: admin.id, action: "STUDENT_EXIT", entity: "students", entityId: studentId, detail: { status, lastDay: date, plan } });
  // Form keluar diganti bagian "Status: ..." setelah berhasil, jadi pesannya lewat flash agar tetap terbaca.
  await setFlash(`${student.name} tercatat ${STUDENT_STATUS_LABEL[status]} dengan hari terakhir ${formatDay(date)}. Akun login dinonaktifkan.`);
  revalidateStudents();
  redirect(`/admin/siswa/${studentId}`);
}

/** Mengembalikan siswa ke status Aktif (misalnya salah input). Kelasnya dipilih lagi lewat Pindah kelas. */
export async function reactivateStudent(studentId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const student = await prisma.student.findUnique({ where: { id: studentId }, select: { name: true, status: true, userId: true } });
  if (!student) return { message: "Data siswa tidak ditemukan." };
  if (student.status === "AKTIF") return { success: true, message: `${student.name} sudah berstatus Aktif.` };

  await prisma.$transaction([
    prisma.student.update({ where: { id: studentId }, data: { status: "AKTIF" } }),
    prisma.user.update({ where: { id: student.userId }, data: { isActive: true } }),
  ]);
  await logAudit({ userId: admin.id, action: "STUDENT_REACTIVATE", entity: "students", entityId: studentId, detail: { before: student.status } });
  await setFlash(`${student.name} kembali berstatus Aktif dan bisa login. Daftarkan lagi ke kelasnya lewat form kelas di halaman ini.`);
  revalidateStudents();
  redirect(`/admin/siswa/${studentId}`);
}
