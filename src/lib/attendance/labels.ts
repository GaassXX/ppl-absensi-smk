// Label dan format tampilan absensi yang dipakai beberapa halaman. Di aplikasi lama ikut diekspor oleh
// komponen React (calendar-event-list.tsx, leave-badge.tsx, dan lainnya); di sini dipisah ke file biasa supaya bisa
// dipakai di file .ts maupun .svelte.

import type { CounselingStatus, LeaveStatus } from "#lib/enums.js";

export const EVENT_TYPE_LABEL = { LIBUR: "Libur", KEGIATAN: "Kegiatan" } as const;

/** Jenis izin (dari leave-badge.tsx). */
export const LEAVE_TYPE_LABEL = { IZIN: "Izin", SAKIT: "Sakit", DISPENSASI: "Dispensasi", PKL: "PKL" } as const;
/** Judul isian `reason` per jenis: alasan izin, nama kegiatan dispensasi, atau tempat PKL (D-27). */
export const LEAVE_REASON_LABEL = { IZIN: "Alasan", SAKIT: "Alasan", DISPENSASI: "Kegiatan", PKL: "Tempat PKL" } as const;

/** Rentang tanggal izin atau kegiatan: "3 Des 2026" atau "3 Des 2026 - 5 Des 2026". */
export function formatLeaveRange(from: Date, to: Date) {
  const fmt = (d: Date, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...opts }).format(d);
  const full = { day: "numeric", month: "short", year: "numeric" } as const;
  if (from.getTime() === to.getTime()) return fmt(from, full);
  return `${fmt(from, full)} - ${fmt(to, full)}`;
}

/** Tab status di antrean konfirmasi izin (dari leave-review-table.tsx). */
export const LEAVE_TABS: { value: LeaveStatus; label: string }[] = [
  { value: "PENDING", label: "Menunggu" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
];

/** Tab dari `?status=`; selain nilai yang dikenal menjadi "Menunggu". */
export function parseLeaveTab(status: unknown): LeaveStatus {
  return LEAVE_TABS.find((t) => t.value === status)?.value ?? "PENDING";
}

/** Status catatan tindak lanjut BK (dari counseling-notes.tsx). */
export const COUNSELING_STATUS_LABEL: Record<CounselingStatus, string> = { DIPROSES: "Dalam proses", SELESAI: "Selesai" };

/** Keterangan halaman rekap kelas (dari class-report-table.tsx). */
export const REPORT_DESCRIPTION =
  "Rekap kehadiran tiap siswa dalam periode yang dipilih. Pilih nama siswa untuk melihat rinciannya.";

/** D-28: jenis rekap dari `?jenis=`. Selain "harian" menjadi rekap per pelajaran. */
export function parseReportKind(value: string | null): "KBM" | "HARIAN" {
  return value === "harian" ? "HARIAN" : "KBM";
}
