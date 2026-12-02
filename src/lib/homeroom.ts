// Guru dan wali kelas (MD-03 sampai MD-05). Pemanggil wajib sudah memanggil requireRole.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/dal";

/** Profil guru beserta kelas yang ia walikan. `null` jika pengguna bukan guru. */
export const getTeacherContext = cache(async (userId: number) => {
  const teacher = await prisma.teacher.findUnique({
    where: { userId },
    select: { id: true, homerooms: { select: { className: true }, orderBy: { className: "asc" } } },
  });
  if (!teacher) return null;
  return { teacherId: teacher.id, homeroomClasses: teacher.homerooms.map((h) => h.className) };
});

/** Guru yang sedang login, beserta id guru dan kelas walinya. */
export async function requireTeacher() {
  const user = await requireRole("TEACHER");
  const ctx = await getTeacherContext(user.id);
  if (!ctx) redirect("/login");
  return { user, ...ctx };
}

/** Wali kelas dari sebuah kelas, atau `null` jika belum diatur. */
export async function getHomeroomTeacher(className: string) {
  const homeroom = await prisma.homeroom.findUnique({
    where: { className },
    select: { teacher: { select: { id: true, name: true, userId: true, user: { select: { isActive: true } } } } },
  });
  return homeroom?.teacher ?? null;
}

/** Apakah pengguna (guru) adalah wali kelas dari kelas tersebut. */
export async function isHomeroomOf(userId: number, className: string) {
  const teacher = await getHomeroomTeacher(className);
  return !!teacher && teacher.userId === userId;
}
