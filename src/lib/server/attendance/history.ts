// Data untuk komponen riwayat siswa (StudentHistory), dari hasil getStudentReport (MG-14).
//
// Di Next.js, komponen riwayat dirender di server, jadi jam dan tanggalnya bisa langsung diformat dengan zona
// waktu sekolah dari #lib/server/config.js. Di SvelteKit, komponen juga dirender ulang di browser (misalnya setelah
// filter periode diganti), padahal config.ts membaca `process.env` yang tidak ada di browser. Karena itu teks
// jam dan tanggal disusun di sini, lalu hanya data yang ditampilkan yang dikirim ke halaman.
import { config } from "#lib/server/config.js";
import { formatDate, formatTime, zonedParts } from "#lib/time.js";
import type { StudentReport } from "./report.js";

type Item = StudentReport["items"][number];

function itemView(item: Item) {
  const tz = config.timezone;
  return {
    sessionId: item.sessionId,
    subject: item.subject,
    status: item.status,
    dateText: formatDate(item.openedAt, tz, { weekday: "short", month: "short" }),
    // D-31: riwayat per pelajaran dikelompokkan per hari ("Jumat, 18 Desember 2026").
    dayKey: zonedParts(item.openedAt, tz).date,
    dayText: formatDate(item.openedAt, tz),
    teacherName: item.teacherName,
    checkInText: item.checkInAt ? formatTime(item.checkInAt, tz) : null,
    checkOutText: item.checkOutAt ? formatTime(item.checkOutAt, tz) : null,
    manualReason: item.manualReason,
    checkoutMissing: item.checkoutMissing,
  };
}

export function studentHistoryView(report: StudentReport) {
  return {
    counts: report.counts,
    eventCounts: report.eventCounts,
    dailyCounts: report.dailyCounts,
    items: report.items.map(itemView),
    eventItems: report.eventItems.map(itemView),
    dailyItems: report.dailyItems.map(itemView),
    calendar: report.calendar,
    leaves: report.leaves.map((l) => ({
      id: l.id,
      type: l.type,
      status: l.status,
      dateFrom: l.dateFrom,
      dateTo: l.dateTo,
      reason: l.reason,
      attachment: l.attachment,
    })),
  };
}

export type StudentHistoryView = ReturnType<typeof studentHistoryView>;
export type HistoryItem = StudentHistoryView["items"][number];
