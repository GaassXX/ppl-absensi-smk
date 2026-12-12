// Guru dan wali kelas (MD-03 sampai MD-05), dari src/lib/homeroom.ts. Pemanggil wajib sudah memanggil requireRole.
// `isHomeroomOfStudent` di file lama tidak dipindah karena tidak dipakai halaman mana pun.
import { redirect } from "@sveltejs/kit";
import { compareClasses, dbDate } from "#lib/academic.js";
import { requireRole } from "./auth.js";
import { db } from "./db.js";
import { getCurrentAcademicYear } from "./queries/academic.js";

export type HomeroomClass = { id: number; name: string; grade: number };

/** Profil guru beserta kelas yang ia walikan di tahun ajaran berjalan. `null` jika pengguna bukan guru. */
export async function getTeacherContext(userId: number) {
  const teacher = await db.query.teachers.findFirst({ where: { userId }, columns: { id: true } });
  if (!teacher) return null;
  const year = await getCurrentAcademicYear();
  const classes: HomeroomClass[] = year
    ? await db.query.classes.findMany({
        where: { homeroomTeacherId: teacher.id, academicYearId: year.id },
        columns: { id: true, name: true, grade: true },
      })
    : [];
  return { teacherId: teacher.id, homeroomClasses: classes.sort(compareClasses) };
}

/** Guru yang sedang login, beserta id guru dan kelas walinya. */
export async function requireTeacher(locals: App.Locals) {
  const user = requireRole(locals, "TEACHER");
  const ctx = await getTeacherContext(user.id);
  if (!ctx) redirect(303, "/login");
  return { user, ...ctx };
}

/** Wali kelas dari sebuah kelas, atau `null` jika belum diatur. */
export async function getHomeroomTeacher(classId: number) {
  const cls = await db.query.classes.findFirst({
    where: { id: classId },
    columns: {},
    with: {
      homeroomTeacher: {
        columns: { id: true, name: true, userId: true },
        with: { user: { columns: { isActive: true } } },
      },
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
 * Apakah pengguna (guru) mengajar di kelas tersebut: punya jadwal aktif untuk kelas itu di semester yang memuat
 * `date` ("YYYY-MM-DD"). Dipakai supaya guru mapel bisa melihat lampiran izin dan menandai izin yang tidak jelas.
 */
export async function teachesClass(userId: number, classId: number, date: string) {
  const day = dbDate(date);
  const schedule = await db.query.schedules.findFirst({
    where: {
      classId,
      isActive: true,
      teacher: { userId },
      semester: { startDate: { lte: day }, endDate: { gte: day } },
    },
    columns: { id: true },
  });
  return !!schedule;
}
