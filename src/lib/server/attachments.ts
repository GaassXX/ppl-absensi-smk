// I4-16 (D-05): lampiran surat izin dan surat dokter. Semua akses ke file lampiran lewat modul ini, supaya
// tempat penyimpanannya bisa diganti (misalnya ke penyimpanan awan jika hosting tidak punya disk permanen)
// tanpa mengubah halaman. Sekarang file disimpan di folder `config.uploadDir` dengan nama acak.
//
// Siklus hidup file:
// - lampiran diganti: file lama langsung dihapus;
// - pengajuan dibatalkan: lampirannya langsung dihapus;
// - masa simpan berakhir (Pengaturan): file dihapus dan `deleted_at` diisi, barisnya tetap ada;
// - file tanpa data (misalnya simpan ke database gagal setelah file ditulis) dibersihkan bersama masa simpan.
import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, count, eq, isNull, sum } from "drizzle-orm";
import { dbDate, isoDate } from "#lib/academic.js";
import {
  ATTACHMENT_MAX_BYTES,
  attachmentKeepUntil,
  formatBytes,
  sickSchoolDays,
  type AttachmentType,
} from "#lib/attendance/attachment-rules.js";
import { addDays, isSchoolDay } from "#lib/attendance/report-rules.js";
import { checkAttachment, type CheckedAttachment } from "./attachment-file.js";
import { logAudit } from "./audit.js";
import type { CurrentUser } from "./auth.js";
import { schoolDaysByClass } from "./attendance/report.js";
import { config } from "./config.js";
import { db } from "./db.js";
import { isHomeroomOf, teachesClass } from "./homeroom.js";
import { logger } from "./logger.js";
import { getStudentClassOn } from "./queries/academic.js";
import { leaveAttachments, leaveRequests } from "./schema.js";
import { schoolNow } from "./school-time.js";
import { getAttachmentSettings, saveAttachmentCleanupStatus, type AttachmentCleanupStatus } from "./settings.js";

/** Nama file yang dibuat modul ini. Nama lain tidak pernah dibaca atau dihapus. */
const FILE_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|pdf)$/;

/** File tanpa data baru dihapus setelah selama ini, supaya file yang sedang disimpan tidak ikut terhapus. */
const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000;

export type Upload = { bytes: Uint8Array; type: AttachmentType };

const UPLOAD_ERRORS: Record<Extract<CheckedAttachment, { ok: false }>["reason"], string> = {
  type: "Lampiran harus berupa foto (JPG atau PNG) atau file PDF.",
  broken: "File lampiran rusak atau tidak lengkap. Coba foto ulang suratnya, atau simpan ulang PDF-nya.",
  active:
    "PDF ini berisi script atau file sisipan, jadi tidak bisa diterima. Kirim foto suratnya, atau scan ulang menjadi PDF biasa.",
};

/** Isian file lampiran dari form: `upload: null` jika kosong, `ok: false` jika bukan file yang diterima. */
export async function readUpload(
  formData: FormData,
  name = "attachment",
): Promise<{ ok: true; upload: Upload | null } | { ok: false; error: string }> {
  const file = formData.get(name);
  if (!(file instanceof File) || file.size === 0) return { ok: true, upload: null };
  if (file.size > ATTACHMENT_MAX_BYTES) {
    return {
      ok: false,
      error: `Ukuran lampiran maksimal ${formatBytes(ATTACHMENT_MAX_BYTES)}. File ini ${formatBytes(file.size)}.`,
    };
  }
  // Isi file diperiksa, lalu data tersembunyi di foto (misalnya lokasi GPS) dibuang sebelum disimpan.
  const checked = checkAttachment(new Uint8Array(await file.arrayBuffer()));
  if (!checked.ok) return { ok: false, error: UPLOAD_ERRORS[checked.reason] };
  return { ok: true, upload: { bytes: checked.bytes, type: checked.type } };
}

function filePath(fileName: string) {
  if (!FILE_NAME.test(fileName)) throw new Error(`Nama file lampiran tidak sah: ${fileName}`);
  return path.join(config.uploadDir, fileName);
}

/** Menulis file baru dengan nama acak, lalu mengembalikan namanya. */
export async function writeUpload(upload: Upload) {
  await mkdir(config.uploadDir, { recursive: true });
  const fileName = `${randomUUID()}.${upload.type.ext}`;
  await writeFile(filePath(fileName), upload.bytes, { flag: "wx" });
  return fileName;
}

/** Menghapus file. Gagal menghapus tidak menggagalkan aksi; file sisa dibersihkan oleh cleanupAttachments. */
export async function removeFile(fileName: string) {
  try {
    await rm(filePath(fileName), { force: true });
  } catch (err) {
    logger.warn({ err, fileName }, "Gagal menghapus file lampiran");
  }
}

/** Isi file lampiran, atau `null` jika filenya tidak ada. */
export async function readAttachmentFile(fileName: string) {
  try {
    return await readFile(filePath(fileName));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

/** Nilai baris `leave_attachments` untuk file yang baru ditulis. */
export function attachmentValues(leaveRequestId: number, fileName: string, upload: Upload, userId: number) {
  return {
    leaveRequestId,
    fileName,
    mimeType: upload.type.mime,
    sizeBytes: upload.bytes.length,
    uploadedBy: userId,
  };
}

/**
 * Menyimpan lampiran untuk pengajuan yang masih menunggu, atau mengganti lampiran lamanya. File lama baru dihapus
 * setelah data baru tersimpan, jadi jika penyimpanan gagal, lampiran lama tetap utuh.
 *
 * Baris pengajuannya dikunci selama menyimpan, dengan syarat statusnya masih menunggu. Wali kelas yang menyetujui
 * pada saat yang sama harus menunggu sampai lampiran tersimpan, dan lampiran untuk pengajuan yang baru saja
 * disetujui, ditolak, atau dibatalkan tidak ikut tersimpan. Dua kiriman lampiran untuk pengajuan yang sama juga
 * disimpan bergiliran. `saved: false` berarti pengajuannya sudah tidak menunggu.
 */
export async function saveAttachment(leaveRequestId: number, upload: Upload, userId: number) {
  const fileName = await writeUpload(upload);
  try {
    const result = await db.transaction(async (tx) => {
      const [pending] = await tx
        .select({ id: leaveRequests.id })
        .from(leaveRequests)
        .where(and(eq(leaveRequests.id, leaveRequestId), eq(leaveRequests.status, "PENDING")))
        .for("update");
      if (!pending) return { saved: false as const };

      const existing = await tx.query.leaveAttachments.findFirst({
        where: { leaveRequestId },
        columns: { id: true, fileName: true, deletedAt: true },
      });
      const values = attachmentValues(leaveRequestId, fileName, upload, userId);
      if (existing) {
        await tx
          .update(leaveAttachments)
          .set({ ...values, uploadedAt: new Date(), deletedAt: null })
          .where(eq(leaveAttachments.id, existing.id));
      } else {
        await tx.insert(leaveAttachments).values(values);
      }
      return { saved: true as const, replaced: !!existing, oldFile: existing && !existing.deletedAt ? existing.fileName : null };
    });
    if (!result.saved) {
      await removeFile(fileName);
      return result;
    }
    if (result.oldFile) await removeFile(result.oldFile);
    return { saved: true as const, replaced: result.replaced };
  } catch (err) {
    await removeFile(fileName);
    throw err;
  }
}

/** Nama file lampiran sebuah pengajuan yang masih ada, untuk dihapus setelah pengajuannya dihapus. */
export async function attachmentFileOf(leaveRequestId: number) {
  const row = await db.query.leaveAttachments.findFirst({
    where: { leaveRequestId, deletedAt: { isNull: true } },
    columns: { fileName: true },
  });
  return row?.fileName ?? null;
}

/**
 * Siapa yang boleh membuka lampiran milik siswa ini: siswa itu sendiri, orang tuanya, wali kelasnya (kelas hari ini
 * atau kelas pada tanggal izin), guru yang mengajar kelasnya pada tanggal izin, Admin TU, dan Guru BK.
 */
export async function canViewAttachment(user: CurrentUser, studentId: number, leaveDate: string) {
  if (user.role === "ADMIN" || user.role === "COUNSELOR") return true;
  if (user.role === "STUDENT" || user.role === "PARENT") {
    const student = await db.query.students.findFirst({
      where: { id: studentId },
      columns: { userId: true },
      with: { parent: { columns: { userId: true } } },
    });
    if (!student) return false;
    return user.role === "STUDENT" ? student.userId === user.id : student.parent?.userId === user.id;
  }
  if (user.role === "TEACHER") {
    for (const date of [schoolNow().date, leaveDate]) {
      const cls = await getStudentClassOn(studentId, date);
      if (cls && (await isHomeroomOf(user.id, cls.id))) return true;
    }
    // Guru mapel yang mengajar kelas siswa pada tanggal izin, supaya bisa memastikan izinnya jelas (D-25).
    const cls = await getStudentClassOn(studentId, leaveDate);
    if (cls && (await teachesClass(user.id, cls.id, leaveDate))) return true;
  }
  return false;
}

/**
 * Jumlah hari sekolah sakit berturut-turut sampai akhir pengajuan baru, termasuk sakit sebelumnya yang
 * bersambung. Hari sekolah dihitung dari jadwal kelas siswa dan hari libur, sama dengan rekap rapor.
 */
export async function sickDaysWithPrevious(studentId: number, from: string, to: string) {
  const cls = await getStudentClassOn(studentId, from);
  if (!cls) return 0;
  // Sakit sebelumnya dicari sampai 60 hari ke belakang; rantai yang lebih panjang tetap melewati batas wajib.
  const since = addDays(from, -60);
  const [previous, daysFor] = await Promise.all([
    db.query.leaveRequests.findMany({
      where: {
        studentId,
        type: "SAKIT",
        status: { in: ["PENDING", "APPROVED"] },
        dateTo: { gte: dbDate(since), lt: dbDate(from) },
      },
      columns: { dateFrom: true, dateTo: true },
    }),
    schoolDaysByClass([cls.id], since, to),
  ]);
  const schoolDays = daysFor(cls.id, new Set());
  return sickSchoolDays(
    { from, to },
    previous.map((p) => ({ from: isoDate(p.dateFrom), to: isoDate(p.dateTo) })),
    (d) => isSchoolDay(d, schoolDays),
  );
}

/** Jumlah lampiran yang masih disimpan dan ukurannya, untuk halaman Pengaturan. */
export async function getAttachmentStats() {
  const [row] = await db
    .select({ count: count(), bytes: sum(leaveAttachments.sizeBytes) })
    .from(leaveAttachments)
    .where(isNull(leaveAttachments.deletedAt));
  return { count: row?.count ?? 0, bytes: Number(row?.bytes ?? 0) };
}

async function storedFiles() {
  try {
    return (await readdir(config.uploadDir)).filter((name) => FILE_NAME.test(name));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

/**
 * Menghapus lampiran yang masa simpannya sudah berakhir, dan file yang tidak punya data. Dijalankan sekali
 * sehari (hooks.server.ts) dan dari tombol di Pengaturan. `userId` diisi jika dijalankan Admin dari tombol.
 */
export async function cleanupAttachments(userId: number | null = null): Promise<AttachmentCleanupStatus> {
  const today = schoolNow().date;
  const [settings, semesterRows, rows] = await Promise.all([
    getAttachmentSettings(),
    db.query.semesters.findMany({ columns: { startDate: true, endDate: true } }),
    db.query.leaveAttachments.findMany({
      where: { deletedAt: { isNull: true } },
      columns: { id: true, fileName: true, leaveRequestId: true },
      with: { leaveRequest: { columns: { dateFrom: true } } },
    }),
  ]);
  const semesters = semesterRows.map((s) => ({ startDate: isoDate(s.startDate), endDate: isoDate(s.endDate) }));

  const expired = rows.filter((r) => {
    const keepUntil = attachmentKeepUntil(isoDate(r.leaveRequest.dateFrom), semesters, settings.keepSemesters);
    return keepUntil !== null && today > keepUntil;
  });
  for (const r of expired) {
    await db
      .update(leaveAttachments)
      .set({ deletedAt: new Date() })
      .where(and(eq(leaveAttachments.id, r.id), isNull(leaveAttachments.deletedAt)));
    await removeFile(r.fileName);
  }

  const known = new Set(rows.filter((r) => !expired.includes(r)).map((r) => r.fileName));
  let orphans = 0;
  for (const name of await storedFiles()) {
    if (known.has(name)) continue;
    const info = await stat(filePath(name)).catch(() => null);
    if (!info || Date.now() - info.mtimeMs < ORPHAN_MIN_AGE_MS) continue;
    await removeFile(name);
    orphans++;
  }

  if (expired.length > 0 || orphans > 0 || userId !== null) {
    await logAudit({
      userId,
      action: "LEAVE_ATTACHMENT_CLEANUP",
      entity: "leave_attachments",
      detail: { expired: expired.map((r) => r.leaveRequestId), orphans, keepSemesters: settings.keepSemesters },
    });
  }
  const status = { at: new Date().toISOString(), expired: expired.length, orphans };
  await saveAttachmentCleanupStatus(status);
  return status;
}

const DAY_MS = 24 * 60 * 60 * 1000;
let cleanupTimer: ReturnType<typeof setInterval> | undefined;

/** Pembersihan otomatis: satu menit setelah server menyala, lalu setiap 24 jam. Tidak perlu cron di server. */
export function scheduleAttachmentCleanup() {
  if (cleanupTimer) return;
  const run = () => cleanupAttachments().catch((err: unknown) => logger.error({ err }, "Gagal membersihkan lampiran izin"));
  setTimeout(run, 60 * 1000).unref();
  cleanupTimer = setInterval(run, DAY_MS);
  cleanupTimer.unref();
}
