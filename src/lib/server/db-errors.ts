// Mengenali error aturan database (MG-04), pengganti pemeriksaan `Prisma.PrismaClientKnownRequestError`.
//
// Drizzle membungkus error dari driver `pg` di dalam `DrizzleQueryError`, dan error aslinya ada di `cause`.
// Karena itu kodenya diperiksa di error itu sendiri dan di `cause`-nya.
// Daftar kode error PostgreSQL: https://www.postgresql.org/docs/current/errcodes-appendix.html

/** Bagian error PostgreSQL yang dipakai: kode SQLSTATE dan nama aturan yang dilanggar. */
type PgError = { code: string; constraint?: string };

function isPgError(value: unknown): value is PgError {
  return typeof value === "object" && value !== null && typeof (value as { code?: unknown }).code === "string";
}

function findPgError(error: unknown): PgError | undefined {
  if (isPgError(error)) return error;
  const cause = typeof error === "object" && error !== null ? (error as { cause?: unknown }).cause : undefined;
  return isPgError(cause) ? cause : undefined;
}

function violates(code: string, error: unknown, constraint?: string) {
  const pgError = findPgError(error);
  return pgError?.code === code && (constraint === undefined || pgError.constraint === constraint);
}

/**
 * Data kembar pada kolom unik (kode `23505`, Prisma: P2002). Contohnya tombol buka sesi ditekan dua kali:
 * permintaan kedua kalah oleh unique (schedule_id, session_date).
 * Isi `constraint` jika hanya satu aturan yang dimaksud, misalnya "attendance_sessions_schedule_id_session_date_key".
 */
export function isUniqueViolation(error: unknown, constraint?: string) {
  return violates("23505", error, constraint);
}

/** Pelanggaran EXCLUDE (kode `23P01`), yaitu riwayat kelas seorang siswa yang tumpang tindih. */
export function isExclusionViolation(error: unknown, constraint?: string) {
  return violates("23P01", error, constraint);
}

/** Pelanggaran CHECK (kode `23514`), misalnya tanggal selesai sebelum tanggal mulai. */
export function isCheckViolation(error: unknown, constraint?: string) {
  return violates("23514", error, constraint);
}
