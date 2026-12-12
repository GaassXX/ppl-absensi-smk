// D-27 (permintaan 13 Desember 2026): catatan PKL (praktik kerja lapangan). Admin TU mencatat siswa yang sedang PKL
// beserta tanggal dan tempatnya, biasanya satu angkatan sekaligus. Selama PKL siswa tidak dihitung alpa, di daftar
// hadir berstatus PKL, dan di rekap tidak dihitung hadir maupun tidak hadir (#lib/attendance/report-rules.ts).
//
// Disimpan di leave_requests dengan jenis PKL, langsung disetujui, sama seperti dispensasi. Tempat PKL disimpan di
// kolom `reason`. Dipakai halaman /admin/pkl (action `create`, `end`, dan `cancel`). Pemanggil wajib sudah memanggil
// requireRole(locals, "ADMIN").
import { fail } from "@sveltejs/kit";
import { EmptyFilter, and, eq } from "drizzle-orm";
import { dbDate, enrolledOn, enrollmentCovers, isoDate } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import {
  INTERNSHIP_MAX_AHEAD_DAYS,
  INTERNSHIP_MAX_BACKDATE_DAYS,
  INTERNSHIP_MAX_DAYS,
  internshipEndSchema,
  internshipSchema,
} from "#lib/validation/leave.js";
import { logAudit } from "./audit.js";
import type { CurrentUser } from "./auth.js";
import { db } from "./db.js";
import { isExclusionViolation } from "./db-errors.js";
import { lockStudentLeaves } from "./leave-lock.js";
import { getClasses } from "./queries/academic.js";
import { leaveRequests } from "./schema.js";
import { schoolNow } from "./school-time.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const LIST_LIMIT = 200;
const days = (from: Date, to: Date) => (to.getTime() - from.getTime()) / DAY_MS;

const CHANGED_MESSAGE = "Data izin siswa baru saja berubah. Muat ulang halaman, lalu simpan lagi.";

/** Mencatat PKL untuk siswa yang dipilih. Siswa yang sudah punya izin/sakit/dispensasi/PKL di rentang itu dilewati. */
export async function createInternship(user: CurrentUser, formData: FormData) {
  const parsed = internshipSchema.safeParse({
    dateFrom: formData.get("dateFrom"),
    dateTo: formData.get("dateTo"),
    place: formData.get("place"),
    studentIds: formData.getAll("studentIds"),
  });
  if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
  const data = parsed.data;

  const from = dbDate(data.dateFrom);
  const to = dbDate(data.dateTo);
  const today = dbDate(schoolNow().date);
  if (days(from, today) > INTERNSHIP_MAX_BACKDATE_DAYS) {
    return fail(
      400,
      fieldError("dateFrom", `Tanggal mulai PKL paling lama ${INTERNSHIP_MAX_BACKDATE_DAYS} hari yang lalu.`, formData),
    );
  }
  if (days(today, from) > INTERNSHIP_MAX_AHEAD_DAYS) {
    return fail(
      400,
      fieldError("dateFrom", `PKL paling cepat dicatat ${INTERNSHIP_MAX_AHEAD_DAYS} hari sebelum mulai.`, formData),
    );
  }
  if (days(from, to) + 1 > INTERNSHIP_MAX_DAYS) {
    return fail(400, fieldError("dateTo", `Satu catatan PKL maksimal ${INTERNSHIP_MAX_DAYS} hari.`, formData));
  }

  const ids = [...new Set(data.studentIds)];
  const students = await db.query.students.findMany({
    where: { id: { in: ids }, status: "AKTIF", user: { isActive: true } },
    columns: { id: true, name: true },
    with: {
      leaveRequests: {
        where: { status: { in: ["PENDING", "APPROVED"] }, dateFrom: { lte: to }, dateTo: { gte: from } },
        columns: { id: true },
      },
    },
  });
  if (students.length === 0) {
    return fail(400, fieldError("studentIds", "Siswa yang dipilih tidak ditemukan atau sudah nonaktif.", formData));
  }

  const skipped = students.filter((s) => s.leaveRequests.length > 0);
  const targets = students.filter((s) => s.leaveRequests.length === 0);
  if (targets.length === 0) {
    return fail(
      400,
      fieldError(
        "studentIds",
        "Semua siswa yang dipilih sudah punya izin, sakit, dispensasi, atau PKL pada rentang tanggal tersebut.",
        formData,
      ),
    );
  }

  const now = new Date();
  try {
    await db.transaction(async (tx) => {
      await lockStudentLeaves(
        tx,
        targets.map((s) => s.id),
      );
      await tx.insert(leaveRequests).values(
        targets.map((s) => ({
          studentId: s.id,
          type: "PKL" as const,
          dateFrom: from,
          dateTo: to,
          reason: data.place,
          status: "APPROVED" as const,
          createdBy: user.id,
          reviewedBy: user.id,
          reviewedAt: now,
        })),
      );
    });
  } catch (err) {
    if (isExclusionViolation(err, "leave_requests_no_overlap")) {
      return fail(400, fieldError("studentIds", CHANGED_MESSAGE, formData));
    }
    throw err;
  }
  await logAudit({
    userId: user.id,
    action: "INTERNSHIP_CREATE",
    entity: "leave_requests",
    detail: {
      studentIds: targets.map((s) => s.id),
      skipped: skipped.map((s) => s.id),
      dateFrom: data.dateFrom,
      dateTo: data.dateTo,
      place: data.place,
    },
  });

  const skippedText = skipped.length
    ? `\n${skipped.length} siswa dilewati karena sudah punya izin, sakit, dispensasi, atau PKL di rentang tanggal itu: ${skipped
        .map((s) => s.name)
        .join(", ")}. Periksa riwayat izinnya di menu Laporan, lalu catat PKL-nya dengan tanggal yang tidak bertabrakan.`
    : "";
  return { success: true, message: `PKL dicatat untuk ${targets.length} siswa.${skippedText}` } satisfies FormState;
}

async function findInternship(formData: FormData) {
  const leaveId = parseId(String(formData.get("leaveId") ?? ""));
  const leave = leaveId
    ? await db.query.leaveRequests.findFirst({
        where: { id: leaveId, type: "PKL" },
        with: { student: { columns: { nis: true, name: true } } },
      })
    : undefined;
  return leave ?? null;
}

/** Mengubah tanggal selesai PKL satu siswa: ditarik lebih awal, atau diperpanjang. */
export async function changeInternshipEnd(user: CurrentUser, formData: FormData) {
  const parsed = internshipEndSchema.safeParse({ leaveId: formData.get("leaveId"), dateTo: formData.get("dateTo") });
  if (!parsed.success) return fail(400, { message: parsed.error.issues[0]?.message ?? "Data tidak valid." } satisfies FormState);
  const leave = await findInternship(formData);
  if (!leave) return fail(400, { message: "Data PKL tidak ditemukan." } satisfies FormState);

  const to = dbDate(parsed.data.dateTo);
  if (to < leave.dateFrom) {
    return fail(400, { message: "Tanggal selesai tidak boleh sebelum tanggal mulai PKL." } satisfies FormState);
  }
  if (days(leave.dateFrom, to) + 1 > INTERNSHIP_MAX_DAYS) {
    return fail(400, { message: `Satu catatan PKL maksimal ${INTERNSHIP_MAX_DAYS} hari.` } satisfies FormState);
  }

  try {
    await db.transaction(async (tx) => {
      await lockStudentLeaves(tx, [leave.studentId]);
      await tx
        .update(leaveRequests)
        .set({ dateTo: to })
        .where(and(eq(leaveRequests.id, leave.id), eq(leaveRequests.type, "PKL")));
    });
  } catch (err) {
    if (isExclusionViolation(err, "leave_requests_no_overlap")) {
      return fail(400, {
        message: `${leave.student.name} sudah punya izin, sakit, atau dispensasi sebelum tanggal itu. Pilih tanggal selesai yang lebih awal.`,
      } satisfies FormState);
    }
    throw err;
  }
  await logAudit({
    userId: user.id,
    action: "INTERNSHIP_END_CHANGE",
    entity: "leave_requests",
    entityId: leave.id,
    detail: { studentId: leave.studentId, nis: leave.student.nis, from: isoDate(leave.dateTo), to: parsed.data.dateTo },
  });
  return { success: true, message: `Tanggal selesai PKL ${leave.student.name} diubah.` } satisfies FormState;
}

/** Menghapus catatan PKL yang salah input. */
export async function cancelInternship(user: CurrentUser, formData: FormData) {
  const leave = await findInternship(formData);
  if (!leave) return fail(400, { message: "Data PKL tidak ditemukan." } satisfies FormState);

  await db.delete(leaveRequests).where(eq(leaveRequests.id, leave.id));
  await logAudit({
    userId: user.id,
    action: "INTERNSHIP_CANCEL",
    entity: "leave_requests",
    entityId: leave.id,
    detail: {
      studentId: leave.studentId,
      nis: leave.student.nis,
      dateFrom: isoDate(leave.dateFrom),
      dateTo: isoDate(leave.dateTo),
      place: leave.reason,
    },
  });
  return { success: true, message: `Catatan PKL ${leave.student.name} dihapus.` } satisfies FormState;
}

/** PKL terbaru. `classId`: hanya siswa yang hari ini terdaftar di kelas itu. */
async function findInternships(classId: number | undefined, today: string) {
  const rows = await db.query.leaveRequests.findMany({
    where: {
      type: "PKL",
      student: classId ? { enrollments: { classId, ...enrolledOn(today) } } : EmptyFilter,
    },
    orderBy: { dateFrom: "desc", id: "desc" },
    limit: LIST_LIMIT,
    with: {
      student: {
        columns: { name: true, nis: true },
        with: { enrollments: { columns: { joinedAt: true, leftAt: true }, with: { class: { columns: { name: true } } } } },
      },
    },
  });
  return rows.map(({ student: { enrollments, ...student }, ...l }) => {
    const from = isoDate(l.dateFrom);
    const to = isoDate(l.dateTo);
    return {
      id: l.id,
      dateFrom: l.dateFrom,
      dateTo: l.dateTo,
      dateToIso: to,
      place: l.reason,
      state: today < from ? ("BELUM" as const) : today > to ? ("SELESAI" as const) : ("BERJALAN" as const),
      student: { ...student, className: enrollments.find((e) => enrollmentCovers(e, from))?.class.name ?? "-" },
    };
  });
}

export type InternshipRow = Awaited<ReturnType<typeof findInternships>>[number];

/** Data halaman /admin/pkl. Daftar PKL mengikuti kelas yang dipilih, atau semua jika belum memilih kelas. */
export async function getInternshipPageData(kelas: string | null) {
  const today = schoolNow().date;
  const classes = await getClasses();
  const selected = kelas === null ? undefined : classes.find((c) => c.name === kelas);
  const [students, internships] = await Promise.all([
    selected
      ? db.query.students.findMany({
          where: { status: "AKTIF", user: { isActive: true }, enrollments: { classId: selected.id, ...enrolledOn(today) } },
          orderBy: { name: "asc" },
          columns: { id: true, nis: true, name: true },
        })
      : Promise.resolve([]),
    findInternships(selected?.id, today),
  ]);
  return { classNames: classes.map((c) => c.name), className: selected?.name, students, internships, today };
}
