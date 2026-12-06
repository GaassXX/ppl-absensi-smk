// I4-16: aturan lampiran surat izin dan surat dokter. Sengaja tanpa database dan tanpa SvelteKit, supaya bisa
// dipakai di browser (batas ukuran, jenis file) dan diuji dengan unit test.
import { addDays } from "./report-rules.js";

/** Ukuran lampiran terbesar yang diterima server, setelah foto dikecilkan di HP. */
export const ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024;

/** Nilai `accept` isian file. Tanpa `capture`, HP menawarkan kamera, galeri, dan file sekaligus. */
export const ATTACHMENT_ACCEPT = "image/jpeg,image/png,application/pdf";

export type AttachmentType =
  { mime: "image/jpeg"; ext: "jpg" } | { mime: "image/png"; ext: "png" } | { mime: "application/pdf"; ext: "pdf" };

const startsWith = (bytes: Uint8Array, signature: number[]) =>
  bytes.length >= signature.length && signature.every((b, i) => bytes[i] === b);

/**
 * Jenis file dari isinya (tanda tangan beberapa byte pertama), bukan dari nama file atau jenis yang dikirim
 * browser, karena keduanya bisa diubah. `null` jika bukan JPG, PNG, atau PDF.
 */
export function detectAttachmentType(bytes: Uint8Array): AttachmentType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { mime: "application/pdf", ext: "pdf" }; // "%PDF-"
  return null;
}

/** "1,4 MB" atau "350 KB". */
export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

type Range = { from: string; to: string };

/** Batas pencarian sakit yang bersambung, agar libur panjang tidak membuat perulangan tak berujung. */
const MAX_GAP_DAYS = 31;

/** Apakah tidak ada hari sekolah di antara `after` dan `before` (keduanya tidak ikut dihitung). */
function noSchoolDayBetween(after: string, before: string, isSchoolDay: (date: string) => boolean) {
  let d = addDays(after, 1);
  for (let i = 0; d < before; i++, d = addDays(d, 1)) {
    if (i >= MAX_GAP_DAYS || isSchoolDay(d)) return false;
  }
  return true;
}

/**
 * Jumlah hari sekolah sakit berturut-turut sampai akhir pengajuan `leave`, termasuk pengajuan sakit sebelumnya
 * yang bersambung: pengajuan baru dimulai pada hari sekolah berikutnya setelah pengajuan lama selesai. Contoh:
 * sakit Jumat lalu diperpanjang Senin dihitung bersama, karena Sabtu dan Minggu bukan hari sekolah.
 *
 * `previous` berisi pengajuan sakit lain siswa itu yang masih menunggu atau sudah disetujui.
 */
export function sickSchoolDays(leave: Range, previous: Range[], isSchoolDay: (date: string) => boolean) {
  let start = leave.from;
  for (;;) {
    const before = previous.find((p) => p.to < start && noSchoolDayBetween(p.to, start, isSchoolDay));
    if (!before) break;
    start = before.from;
  }
  let days = 0;
  for (let d = start; d <= leave.to; d = addDays(d, 1)) if (isSchoolDay(d)) days++;
  return days;
}

/**
 * Tanggal terakhir lampiran disimpan: akhir semester ke-`keepSemesters` setelah semester tanggal izin. Contoh:
 * izin di semester Ganjil 2026/2027 dengan `keepSemesters = 1` disimpan sampai semester Genap 2026/2027 berakhir.
 *
 * Tanggal izin di libur antarsemester ikut semester sebelumnya. `null` jika semester tujuannya belum dibuat
 * Admin: lampiran tetap disimpan dulu, karena lebih aman menunda penghapusan daripada menghapus terlalu cepat.
 */
export function attachmentKeepUntil(
  leaveDate: string,
  semesters: { startDate: string; endDate: string }[],
  keepSemesters: number,
): string | null {
  const sorted = [...semesters].sort((a, b) => a.startDate.localeCompare(b.startDate));
  let index = -1;
  sorted.forEach((s, i) => {
    if (s.startDate <= leaveDate) index = i;
  });
  if (index < 0) return null;
  return sorted[index + keepSemesters]?.endDate ?? null;
}
