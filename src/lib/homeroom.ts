// Guru dan wali kelas (MD-03 sampai MD-05). Pemanggil wajib sudah memanggil requireRole.
// Iterasi 4: wali kelas disimpan di classes.homeroom_teacher_id, per tahun ajaran.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";
import { compareClasses } from "@/lib/academic";
import { getCurrentAcademicYear, getStudentClassOn } from "@/lib/queries/academic";

export type HomeroomClass = { id: number; name: string; grade: number };

/** Profil guru beserta kelas yang ia walikan di tahun ajaran berjalan. `null` jika pengguna bukan guru. */
export const getTeacherContext = cache(async (userId: number) => {
  const teacher = await prisma.teacher.findUnique({ where: { userId }, select: { id: true } });
  if (!teacher) return null;
  const year = await getCurrentAcademicYear();
  const classes: HomeroomClass[] = year
    ? await prisma.schoolClass.findMany({
        where: { homeroomTeacherId: teacher.id, academicYearId: year.id },
        select: { id: true, name: true, grade: true },
      })
    : [];
  return { teacherId: teacher.id, homeroomClasses: classes.sort(compareClasses) };
});

/** Guru yang sedang login, beserta id guru dan kelas walinya. */
export async function requireTeacher() {
  const user = await requireRole("TEACHER");
  const ctx = await getTeacherContext(user.id);
  if (!ctx) redirect("/login");
  return { user, ...ctx };
}

/** Wali kelas dari sebuah kelas, atau `null` jika belum diatur. */
export async function getHomeroomTeacher(classId: number) {
  const cls = await prisma.schoolClass.findUnique({
    where: { id: classId },
    select: {
      homeroomTeacher: { select: { id: true, name: true, userId: true, user: { select: { isActive: true } } } },
    },
  });
  return cls?.homeroomTeacher ?? null;
}

/** Apakah pengguna (guru) adalah wali kelas dari kelas tersebut. */
export async function isHomeroomOf(userId: number, classId: number) {
  const teacher = await getHomeroomTeacher(classId);
  return !!teacher && teacher.userId === userId;
}

/**
 * Apakah pengguna (guru) adalah wali kelas siswa saat ini. Izin dikonfirmasi wali kelas dari
 * kelas siswa hari ini, sehingga siswa yang pindah kelas ditangani wali kelas barunya.
 */
export async function isHomeroomOfStudent(userId: number, studentId: number) {
  const cls = await getStudentClassOn(studentId);
  return !!cls && (await isHomeroomOf(userId, cls.id));
}
