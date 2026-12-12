// Aturan bisnis yang bisa diatur lewat environment tanpa mengubah kode.
// Nilai default mengikuti keputusan tim (lihat docs/3-keputusan.md).
// Letaknya di src/lib/server/ (MG-14) supaya SvelteKit menolak impor dari komponen saat build: isinya membaca
// process.env, yang tidak ada di browser.

import path from "node:path";

function intEnv(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const config = {
  /** Zona waktu sekolah. */
  timezone: process.env.APP_TIMEZONE || "Asia/Jakarta",
  /** Siswa Terlambat jika check-in lebih dari N menit setelah sesi dibuka (FR-08). */
  lateAfterMinutes: intEnv("LATE_AFTER_MINUTES", 5),
  /** Akurasi GPS terburuk yang masih diterima, dalam meter (NFR-06). */
  maxGpsAccuracyM: intEnv("MAX_GPS_ACCURACY_M", 50),
  /** Guru boleh membuka sesi N menit sebelum jam pelajaran dimulai. */
  openSessionEarlyMinutes: intEnv("OPEN_SESSION_EARLY_MINUTES", 15),
  /** Username dikunci sementara setelah sekian kali password salah (NFR-02). */
  loginMaxAttempts: intEnv("LOGIN_MAX_ATTEMPTS", 5),
  /** Jendela hitungan login gagal sekaligus lama kunci, dalam menit. */
  loginLockMinutes: intEnv("LOGIN_LOCK_MINUTES", 15),
  /**
   * I4-16 (D-05): folder lampiran surat izin. Relatif terhadap folder tempat aplikasi dijalankan. Harus di luar
   * `static/`, supaya file hanya bisa dibuka lewat /lampiran/[id] yang memeriksa hak akses.
   */
  uploadDir: path.resolve(process.env.UPLOAD_DIR || "uploads"),
};
