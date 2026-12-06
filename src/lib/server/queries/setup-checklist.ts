// Daftar persiapan tahun ajaran di dashboard admin (I4-10, MG-15), dari src/lib/queries/setup-checklist.ts.
// Pemanggil wajib sudah memanggil requireRole("ADMIN").
import { and, count, eq } from "drizzle-orm";
import {
  academicYearName,
  formatDay,
  isoDate,
  pickCurrent,
  semesterLabel,
  shiftDate,
  startYearOf,
  yearRefDate,
} from "#lib/academic.js";
import { db } from "../db.js";
import { classEnrollments, classes, majors, schedules, subjects } from "../schema.js";
import { schoolNow } from "../school-time.js";
import { enrollmentCoversSql } from "./academic.js";

export type SetupStep = {
  key: string;
  label: string;
  done: boolean;
  detail: string;
  href: string;
  /** Teks tautan saat langkah belum selesai. */
  cta: string;
};

export type SetupChecklist = { yearName: string; upcoming: boolean; steps: SetupStep[] };

/** Berapa hari sebelum tahun ajaran baru dimulai kartu persiapannya muncul. */
export const PREP_WINDOW_DAYS = 60;

const numberId = new Intl.NumberFormat("id-ID");

/**
 * Kartu persiapan muncul selama data tahun ajaran berjalan belum lengkap, dan muncul lagi
 * menjelang tahun ajaran baru (60 hari sebelum dimulai, atau saat tahun berjalan tinggal 60 hari
 * dan tahun berikutnya belum dibuat). `null` jika semuanya sudah lengkap.
 */
export async function getSetupChecklist(): Promise<SetupChecklist | null> {
  const today = schoolNow().date;
  const windowEnd = shiftDate(today, PREP_WINDOW_DAYS);
  const [years, majorCount, subjectCount, location] = await Promise.all([
    db.query.academicYears.findMany({ orderBy: { startDate: "asc" }, with: { semesters: { orderBy: { number: "asc" } } } }),
    db.$count(majors),
    db.$count(subjects, eq(subjects.isActive, true)),
    db.query.schoolLocations.findFirst({ where: { isActive: true }, columns: { name: true, radiusM: true } }),
  ]);

  const current = pickCurrent(years, today);
  const upcoming = years.find((y) => isoDate(y.startDate) > today) ?? null;
  // `findFirst` Drizzle mengembalikan `undefined` jika tidak ada, Prisma `null`.
  const shared = { majorCount, subjectCount, location: location ?? null, hasEarlierYear: false };

  // Menjelang tahun ajaran baru: persiapkan tahun itu.
  if (upcoming && isoDate(upcoming.startDate) <= windowEnd) {
    const checklist = await yearChecklist(upcoming, { ...shared, hasEarlierYear: years[0].id !== upcoming.id }, true);
    if (checklist.steps.some((s) => !s.done)) return checklist;
  } else if (!upcoming && current && isoDate(current.endDate) <= windowEnd) {
    const start = startYearOf(current.name);
    const name = start === null ? "berikutnya" : academicYearName(start + 1);
    return {
      yearName: name,
      upcoming: true,
      steps: [
        {
          key: "year",
          label: "Tahun ajaran dan semester",
          done: false,
          detail: `Tahun ajaran ${current.name} berakhir ${formatDay(current.endDate)}. Tentukan tanggal tahun ajaran ${name} dan semesternya.`,
          href: "/admin/tahun-ajaran/baru",
          cta: `Tambah tahun ajaran ${name}`,
        },
        ...laterSteps(shared),
      ],
    };
  }

  if (!current) {
    return {
      yearName: "pertama",
      upcoming: false,
      steps: [
        {
          key: "year",
          label: "Tahun ajaran dan semester",
          done: false,
          detail: "Tentukan tanggal mulai dan selesai tahun ajaran beserta semesternya.",
          href: "/admin/tahun-ajaran/baru",
          cta: "Tambah tahun ajaran",
        },
        ...laterSteps(shared),
      ],
    };
  }
  const checklist = await yearChecklist(current, { ...shared, hasEarlierYear: years[0].id !== current.id }, false);
  return checklist.steps.some((s) => !s.done) ? checklist : null;
}

type Shared = {
  majorCount: number;
  subjectCount: number;
  location: { name: string; radiusM: number } | null;
  hasEarlierYear: boolean;
};

/** Langkah setelah tahun ajaran, saat tahun ajarannya belum ada. */
function laterSteps(shared?: Omit<Shared, "hasEarlierYear">): SetupStep[] {
  return [
    majorStep(shared?.majorCount ?? null),
    {
      key: "classes",
      label: "Kelas dan wali kelas",
      done: false,
      detail: "Buat kelas setelah tahun ajaran ada.",
      href: "/admin/kelas",
      cta: "Buka Kelas",
    },
    subjectStep(shared?.subjectCount ?? null),
    {
      key: "students",
      label: "Siswa di kelas",
      done: false,
      detail: "Masukkan siswa ke kelas setelah kelas dibuat.",
      href: "/admin/siswa",
      cta: "Buka Siswa",
    },
    {
      key: "schedules",
      label: "Jadwal pelajaran",
      done: false,
      detail: "Susun jadwal per semester setelah kelas dibuat.",
      href: "/admin/jadwal",
      cta: "Buka Jadwal",
    },
    locationStep(shared?.location),
  ];
}

function majorStep(count: number | null): SetupStep {
  const done = !!count;
  return {
    key: "majors",
    label: "Jurusan",
    done,
    detail: done ? `${count} jurusan` : "Tambahkan jurusan, misalnya RPL dan TKJ.",
    href: "/admin/kelas/jurusan",
    cta: "Tambah jurusan",
  };
}

function subjectStep(count: number | null): SetupStep {
  const done = !!count;
  return {
    key: "subjects",
    label: "Mata pelajaran",
    done,
    detail: done ? `${count} mapel aktif` : "Tambahkan mata pelajaran yang diajarkan.",
    href: "/admin/mapel",
    cta: "Tambah mapel",
  };
}

function locationStep(location: { name: string; radiusM: number } | null | undefined): SetupStep {
  return {
    key: "location",
    label: "Lokasi sekolah",
    done: !!location,
    detail: location
      ? `${location.name}, radius ${location.radiusM} meter`
      : "Tentukan titik dan radius sekolah agar siswa bisa absen.",
    href: "/admin/lokasi",
    cta: "Atur lokasi",
  };
}

async function yearChecklist(
  year: {
    id: number;
    name: string;
    startDate: Date;
    endDate: Date;
    semesters: { id: number; number: number; startDate: Date; endDate: Date }[];
  },
  shared: Shared,
  upcoming: boolean,
): Promise<SetupChecklist> {
  const today = schoolNow().date;
  const semester = (upcoming ? year.semesters[0] : (pickCurrent(year.semesters, today) ?? year.semesters[0])) ?? null;
  const refDate = yearRefDate(year, today);
  // Dua `groupBy` Prisma menjadi select dengan `.groupBy()` (pola MG-11). Filter lewat relasi kelas
  // (`class: { academicYearId }`) menjadi join ke tabel kelas.
  const [classRows, enrolled, scheduled] = await Promise.all([
    db.query.classes.findMany({ where: { academicYearId: year.id }, columns: { id: true, homeroomTeacherId: true } }),
    db
      .select({ classId: classEnrollments.classId, count: count() })
      .from(classEnrollments)
      .innerJoin(classes, eq(classes.id, classEnrollments.classId))
      .where(and(eq(classes.academicYearId, year.id), enrollmentCoversSql(refDate)))
      .groupBy(classEnrollments.classId),
    semester
      ? db
          .select({ classId: schedules.classId, count: count() })
          .from(schedules)
          .where(and(eq(schedules.semesterId, semester.id), eq(schedules.isActive, true)))
          .groupBy(schedules.classId)
      : Promise.resolve([]),
  ]);

  const noHomeroom = classRows.filter((c) => c.homeroomTeacherId === null).length;
  const withStudents = new Set(enrolled.map((e) => e.classId));
  const emptyClasses = classRows.filter((c) => !withStudents.has(c.id)).length;
  const studentCount = enrolled.reduce((sum, e) => sum + e.count, 0);
  const withSchedules = new Set(scheduled.map((s) => s.classId));
  const unscheduled = classRows.filter((c) => !withSchedules.has(c.id)).length;
  const scheduleCount = scheduled.reduce((sum, s) => sum + s.count, 0);
  const hasClasses = classRows.length > 0;
  const semesterName = semester ? semesterLabel({ number: semester.number, academicYear: year }) : null;

  const steps: SetupStep[] = [
    {
      key: "year",
      label: "Tahun ajaran dan semester",
      done: year.semesters.length > 0,
      detail: `${year.name}: ${formatDay(year.startDate)} sampai ${formatDay(year.endDate)}`,
      href: `/admin/tahun-ajaran/${year.id}`,
      cta: "Periksa tanggal",
    },
    majorStep(shared.majorCount),
    {
      key: "classes",
      label: "Kelas dan wali kelas",
      done: hasClasses && noHomeroom === 0,
      detail: !hasClasses
        ? `Belum ada kelas untuk ${year.name}.${shared.hasEarlierYear ? " Bisa disalin dari tahun ajaran sebelumnya." : ""}`
        : noHomeroom > 0
          ? `${classRows.length} kelas, ${noHomeroom} kelas belum punya wali kelas.`
          : `${classRows.length} kelas, semua punya wali kelas.`,
      href: `/admin/kelas?tahun=${year.id}`,
      cta: hasClasses ? "Atur wali kelas" : "Buat kelas",
    },
    subjectStep(shared.subjectCount),
    {
      key: "students",
      label: "Siswa di kelas",
      done: hasClasses && emptyClasses === 0,
      detail: !hasClasses
        ? "Masukkan siswa setelah kelas dibuat."
        : emptyClasses > 0
          ? `${numberId.format(studentCount)} siswa, ${emptyClasses} kelas belum punya siswa.${upcoming && shared.hasEarlierYear ? " Naikkan siswa lewat Kenaikan kelas, lalu impor siswa baru kelas X." : ""}`
          : `${numberId.format(studentCount)} siswa di ${classRows.length} kelas.`,
      href: upcoming && shared.hasEarlierYear ? "/admin/kelas/kenaikan" : "/admin/siswa/impor",
      cta: upcoming && shared.hasEarlierYear ? "Kenaikan kelas" : "Impor siswa",
    },
    {
      key: "schedules",
      label: "Jadwal pelajaran",
      done: hasClasses && !!semester && unscheduled === 0,
      detail: !semester
        ? "Semester belum diatur."
        : !hasClasses
          ? `Susun jadwal ${semesterName} setelah kelas dibuat.`
          : unscheduled > 0
            ? `${unscheduled} kelas belum punya jadwal di ${semesterName}.`
            : `${scheduleCount} jadwal aktif di ${semesterName}.`,
      href: semester ? `/admin/jadwal?semester=${semester.id}` : "/admin/jadwal",
      cta: "Susun jadwal",
    },
    locationStep(shared.location),
  ];
  return { yearName: year.name, upcoming, steps };
}
