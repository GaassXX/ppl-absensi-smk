// Kolom `time` di Prisma bertipe DateTime; hanya jam dan menit (UTC) yang dipakai.

export const DAY_LABELS: Record<number, string> = {
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
  7: "Minggu",
};

/** "07:30" -> Date 1970-01-01T07:30:00Z */
export function timeToDate(hhmm: string) {
  return new Date(`1970-01-01T${hhmm}:00Z`);
}

/** Date -> "07:30" */
export function dateToTime(date: Date) {
  return date.toISOString().slice(11, 16);
}

// ---------- Input jam di form jadwal (PU-13) ----------

const pad = (n: number) => String(n).padStart(2, "0");
const LAST_MINUTE_OF_DAY = 23 * 60 + 59;

/** Pilihan menit di form jadwal: kelipatan 5. */
export const MINUTE_STEP = 5;

/** Tombol durasi di form jadwal: 1 JP sampai 4 JP. */
export const LESSON_COUNTS = [1, 2, 3, 4] as const;

/** "07:30" -> 450, atau `null` jika bukan format HH:MM yang sah. */
export function parseHhmm(value: string | null | undefined) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value ?? "");
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** 450 -> "07:30" */
export function minutesToHhmm(minutes: number) {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Jam ditambah sekian menit, atau `null` jika melewati 23:59 (jadwal tidak boleh melewati tengah malam). */
export function addMinutes(hhmm: string, minutes: number) {
  const start = parseHhmm(hhmm);
  if (start === null) return null;
  const end = start + minutes;
  return end <= LAST_MINUTE_OF_DAY ? minutesToHhmm(end) : null;
}

/**
 * Pilihan menit "00", "05", ..., "55". Menit yang tidak kelipatan 5 (misalnya jadwal lama 07:42
 * atau hasil 1 JP = 42 menit) ditambahkan agar nilai yang sudah ada tidak hilang saat form dibuka.
 */
export function minuteOptions(...extra: (string | null | undefined)[]) {
  const options = new Set(Array.from({ length: 60 / MINUTE_STEP }, (_, i) => pad(i * MINUTE_STEP)));
  for (const value of extra) {
    const minutes = parseHhmm(value);
    if (minutes !== null) options.add(pad(minutes % 60));
  }
  return [...options].sort();
}

/** Berapa JP antara jam mulai dan selesai, atau `null` jika bukan kelipatan lama 1 JP. */
export function lessonCount(start: string, end: string, lessonMinutes: number) {
  const s = parseHhmm(start);
  const e = parseHhmm(end);
  if (s === null || e === null || e <= s || (e - s) % lessonMinutes !== 0) return null;
  return (e - s) / lessonMinutes;
}
