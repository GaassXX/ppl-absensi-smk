// Tahun ajaran, semester, kelas, dan mapel (iterasi 4, docs/arsip/iterasi-4-langkah-1.md bagian 3).
// Fungsi di sini murni (tanpa database) agar mudah diuji dan bisa dipakai seed.
// Query database ada di #lib/server/queries/academic.ts.

export const GRADES = [10, 11, 12, 13] as const;

const GRADE_LABEL: Record<number, string> = { 10: "X", 11: "XI", 12: "XII", 13: "XIII" };

export const SEMESTER_NAME: Record<number, string> = { 1: "Ganjil", 2: "Genap" };

/** Batas rombel yang dibuat sekaligus lewat "Tambah beberapa kelas". */
export const MAX_BULK_CLASSES = 20;

/** 11 -> "XI" */
export function gradeLabel(grade: number) {
  return GRADE_LABEL[grade] ?? String(grade);
}

/** Nama kelas dari tingkat, kode jurusan, dan nomor rombel: (11, "RPL", 1) -> "XI RPL 1". */
export function classNameFor(grade: number, majorCode: string, section: number) {
  return `${gradeLabel(grade)} ${majorCode} ${section}`;
}

/** "Semester Ganjil 2026/2027" */
export function semesterLabel(semester: { number: number; academicYear: { name: string } }) {
  return `Semester ${SEMESTER_NAME[semester.number] ?? semester.number} ${semester.academicYear.name}`;
}

/** 2026 -> "2026/2027" */
export function academicYearName(startYear: number) {
  return `${startYear}/${startYear + 1}`;
}

/** "2026/2027" -> 2026, atau `null` jika formatnya salah. */
export function startYearOf(name: string) {
  const match = /^(\d{4})\/(\d{4})$/.exec(name);
  if (!match || Number(match[2]) !== Number(match[1]) + 1) return null;
  return Number(match[1]);
}

/**
 * Usulan tanggal untuk tahun ajaran baru: 1 Juli sampai 30 Juni, semester Ganjil Juli-Desember
 * dan Genap Januari-Juni. Admin TU menyesuaikannya dengan kalender pendidikan provinsi.
 */
export function defaultYearDates(startYear: number) {
  const next = startYear + 1;
  return {
    name: academicYearName(startYear),
    startDate: `${startYear}-07-01`,
    endDate: `${next}-06-30`,
    semesters: [
      { number: 1, startDate: `${startYear}-07-01`, endDate: `${startYear}-12-31` },
      { number: 2, startDate: `${next}-01-01`, endDate: `${next}-06-30` },
    ],
  };
}

/** Kolom @db.Date (tengah malam UTC) -> "YYYY-MM-DD". */
export function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" -> Date untuk kolom @db.Date (tengah malam UTC). */
export function dbDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

/**
 * Tanggal kolom @db.Date sebagai teks lengkap, misalnya "1 Juli 2026", atau dengan hari
 * ("Senin, 7 Juli 2026") jika `withWeekday`. Bulan ditulis lengkap agar mudah dibaca.
 */
export function formatDay(date: Date | string, { withWeekday = false }: { withWeekday?: boolean } = {}) {
  const d = typeof date === "string" ? dbDate(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: withWeekday ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/** Rentang tanggal lengkap: "1 Juli 2026 sampai 31 Desember 2026". */
export function formatDayRange(from: Date | string, to: Date | string) {
  return `${formatDay(from)} sampai ${formatDay(to)}`;
}

/** Geser tanggal "YYYY-MM-DD" sejumlah hari. */
export function shiftDate(date: string, days: number) {
  const d = dbDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDate(d);
}

type DateRange = { startDate: Date; endDate: Date };

/** Apakah rentang tanggal (inklusif) memuat tanggal "YYYY-MM-DD". */
export function rangeCovers(range: DateRange, date: string) {
  return isoDate(range.startDate) <= date && isoDate(range.endDate) >= date;
}

/**
 * Tanggal acuan sebuah tahun ajaran: hari ini jika sedang berjalan, tanggal mulainya jika belum
 * dimulai, atau tanggal selesainya jika sudah lewat. Dipakai untuk "siswa di kelas ini".
 */
export function yearRefDate(year: DateRange, today: string) {
  const start = isoDate(year.startDate);
  const end = isoDate(year.endDate);
  return today < start ? start : today > end ? end : today;
}

/**
 * Tahun ajaran atau semester berjalan (D-09): yang rentangnya memuat tanggal. Saat libur di
 * antaranya, yang terakhir sudah dimulai. Jika belum ada yang dimulai, yang paling awal.
 */
export function pickCurrent<T extends DateRange>(items: T[], date: string): T | null {
  const sorted = [...items].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  const covering = sorted.find((item) => rangeCovers(item, date));
  if (covering) return covering;
  const started = sorted.filter((item) => isoDate(item.startDate) <= date);
  return started.at(-1) ?? sorted[0] ?? null;
}

type Enrollment = { joinedAt: Date; leftAt: Date | null };

/** Apakah riwayat kelas memuat tanggal "YYYY-MM-DD" (tanggal keluar inklusif). */
export function enrollmentCovers(enrollment: Enrollment, date: string) {
  return isoDate(enrollment.joinedAt) <= date && (enrollment.leftAt === null || isoDate(enrollment.leftAt) >= date);
}

/** Apakah riwayat kelas beririsan dengan rentang tanggal [from, to]. */
export function enrollmentOverlaps(enrollment: Enrollment, from: string, to: string) {
  return isoDate(enrollment.joinedAt) <= to && (enrollment.leftAt === null || isoDate(enrollment.leftAt) >= from);
}

// Dua filter di bawah dipakai di `where` relational query Drizzle (MG-09), langsung atau di dalam filter relasi
// (`enrollments: { ...enrolledOn(date), classId }`, pengganti `some` di Prisma). Berbeda dengan Prisma,
// "kolom kosong" ditulis `{ isNull: true }`, bukan `null`. Tanpa `as const` di seluruh objek: Drizzle menolak
// daftar `OR` yang readonly.

/** Filter Drizzle untuk riwayat kelas (class_enrollments) yang memuat tanggal "YYYY-MM-DD". */
export function enrolledOn(date: string) {
  const day = dbDate(date);
  return { joinedAt: { lte: day }, OR: [{ leftAt: { isNull: true as const } }, { leftAt: { gte: day } }] };
}

/** Filter Drizzle untuk riwayat kelas yang beririsan dengan periode [from, to]. */
export function enrolledBetween(from: string, to: string) {
  return { joinedAt: { lte: dbDate(to) }, OR: [{ leftAt: { isNull: true as const } }, { leftAt: { gte: dbDate(from) } }] };
}

/** Spasi tunggal tanpa spasi di tepi: "  Basis   Data " -> "Basis Data". */
export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ");
}

/** Kunci unik mapel: "Basis  data" dan "Basis Data" sama-sama "basis data". */
export function subjectNameKey(name: string) {
  return normalizeName(name).toLocaleLowerCase("id-ID");
}

/** Kunci pencocokan nama kelas di file impor: "xi rpl1" dan "XI RPL 1" sama-sama "XIRPL1". */
export function classNameKey(name: string) {
  return name.replace(/\s+/g, "").toUpperCase();
}

/** Mengurutkan nama kelas secara alami: "X RPL 2" sebelum "X RPL 10". */
export function compareClassNames(a: string, b: string) {
  return a.localeCompare(b, "id", { numeric: true });
}

/** Mengurutkan kelas: tingkat, lalu nama. */
export function compareClasses(a: { grade: number; name: string }, b: { grade: number; name: string }) {
  return a.grade - b.grade || compareClassNames(a.name, b.name);
}
