// I4-07: jadwal per semester, bisa difilter kelas dan guru (MG-11), dari src/app/admin/jadwal/page.tsx.
import { compareClassNames, pickCurrent, semesterLabel } from "#lib/academic.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getClasses, getSemesters } from "#lib/server/queries/academic.js";
import { getTeacherOptions } from "#lib/server/queries/master-data.js";
import { schoolNow } from "#lib/server/school-time.js";
import { SCHEDULE_WITH } from "./schedule.server.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const sp = url.searchParams;
  const [semesters, teacherOptions] = await Promise.all([getSemesters(), getTeacherOptions()]);
  const current = pickCurrent(semesters, schoolNow().date);
  const semester = semesters.find((s) => String(s.id) === sp.get("semester")) ?? current;
  if (!semester) return { semester: null };

  const classes = await getClasses(semester.academicYearId);
  const kelas = sp.get("kelas");
  const selectedClass = kelas !== null ? classes.find((c) => c.name === kelas) : undefined;
  const guru = sp.get("guru");
  const teacherFilter = guru !== null && /^\d+$/.test(guru) ? Number(guru) : undefined;

  const schedules = await db.query.schedules.findMany({
    where: {
      semesterId: semester.id,
      ...(selectedClass && { classId: selectedClass.id }),
      ...(teacherFilter && { teacherId: teacherFilter }),
    },
    orderBy: { isActive: "desc", day: "asc", startTime: "asc" },
    with: SCHEDULE_WITH,
  });
  schedules.sort(
    (a, b) =>
      Number(b.isActive) - Number(a.isActive) ||
      a.day - b.day ||
      a.startTime.getTime() - b.startTime.getTime() ||
      compareClassNames(a.class.name, b.class.name),
  );

  return {
    semester: { id: semester.id, label: semesterLabel(semester), startDate: semester.startDate, endDate: semester.endDate },
    isCurrent: semester.id === current?.id,
    semesters: semesters.map((s) => ({ id: s.id, label: `${semesterLabel(s)}${s.id === current?.id ? " (berjalan)" : ""}` })),
    classes: classes.map((c) => ({ id: c.id, name: c.name })),
    teacherOptions,
    selectedClass: selectedClass ? { id: selectedClass.id, name: selectedClass.name } : null,
    teacherFilter: teacherFilter ?? null,
    // Untuk pesan daftar kosong: "Budi Santoso belum punya jadwal di Semester Ganjil 2026/2027."
    teacherName: teacherOptions.find((t) => t.value === teacherFilter)?.label.replace(/ \(.*\)$/, ""),
    schedules,
  };
};
