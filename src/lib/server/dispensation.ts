// MD-06: dispensasi untuk siswa yang mengikuti kegiatan sekolah (MG-14), dari src/app/actions/dispensation.ts dan
// src/lib/queries/dispensation.ts. Berbeda dengan izin/sakit, dispensasi dibuat guru, wali kelas, atau Admin TU
// (bukan diajukan siswa), bisa untuk banyak siswa sekaligus, dan langsung disetujui sehingga siswa tidak dihitung
// alpa pada tanggal itu.
//
// Dipakai halaman /guru/dispensasi dan /admin/dispensasi (action `create` dan `cancel`). Id dispensasi yang
// dibatalkan dikirim lewat isian tersembunyi, pengganti `.bind()`. Pemanggil wajib sudah memanggil requireRole,
// lalu meneruskan penggunanya ke sini.
import { fail } from "@sveltejs/kit";
import { EmptyFilter, eq } from "drizzle-orm";
import { dbDate, enrolledOn, enrollmentCovers, isoDate } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { parseId } from "#lib/params.js";
import { userDisplayName } from "#lib/user-name.js";
import {
  DISPENSATION_MAX_AHEAD_DAYS,
  DISPENSATION_MAX_DAYS,
  LEAVE_MAX_BACKDATE_DAYS,
  dispensationSchema,
} from "#lib/validation/leave.js";
import { logAudit } from "./audit.js";
import type { CurrentUser } from "./auth.js";
import { db } from "./db.js";
import { getClasses } from "./queries/academic.js";
import { leaveRequests } from "./schema.js";
import { schoolNow } from "./school-time.js";
import { USER_NAME_WITH } from "./user-name.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const LIST_LIMIT = 100;

export async function createDispensation(user: CurrentUser, formData: FormData) {
  const parsed = dispensationSchema.safeParse({
    dateFrom: formData.get("dateFrom"),
    dateTo: formData.get("dateTo"),
    reason: formData.get("reason"),
    studentIds: formData.getAll("studentIds"),
  });
  if (!parsed.success) return fail(400, invalidForm(parsed.error, formData));
  const data = parsed.data;

  const from = dbDate(data.dateFrom);
  const to = dbDate(data.dateTo);
  const today = dbDate(schoolNow().date);
  if ((today.getTime() - from.getTime()) / DAY_MS > LEAVE_MAX_BACKDATE_DAYS) {
    return fail(
      400,
      fieldError(
        "dateFrom",
        `Dispensasi paling lambat dibuat ${LEAVE_MAX_BACKDATE_DAYS} hari setelah tanggal kegiatan.`,
        formData,
      ),
    );
  }
  if ((from.getTime() - today.getTime()) / DAY_MS > DISPENSATION_MAX_AHEAD_DAYS) {
    return fail(
      400,
      fieldError("dateFrom", `Dispensasi paling cepat dibuat ${DISPENSATION_MAX_AHEAD_DAYS} hari sebelumnya.`, formData),
    );
  }
  if ((to.getTime() - from.getTime()) / DAY_MS + 1 > DISPENSATION_MAX_DAYS) {
    return fail(400, fieldError("dateTo", `Satu dispensasi maksimal ${DISPENSATION_MAX_DAYS} hari.`, formData));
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

  // Siswa yang sudah punya izin/sakit/dispensasi di tanggal itu dilewati agar tidak tumpang tindih.
  const skipped = students.filter((s) => s.leaveRequests.length > 0);
  const targets = students.filter((s) => s.leaveRequests.length === 0);
  if (targets.length === 0) {
    return fail(
      400,
      fieldError("studentIds", "Semua siswa yang dipilih sudah punya izin/sakit/dispensasi pada tanggal tersebut.", formData),
    );
  }

  // `createMany` menjadi satu `insert` dengan banyak baris.
  const now = new Date();
  await db.insert(leaveRequests).values(
    targets.map((s) => ({
      studentId: s.id,
      type: "DISPENSASI" as const,
      dateFrom: from,
      dateTo: to,
      reason: data.reason,
      status: "APPROVED" as const,
      // DB-14: pembuat dicatat di created_by. Dispensasi langsung disetujui oleh pembuatnya.
      createdBy: user.id,
      reviewedBy: user.id,
      reviewedAt: now,
    })),
  );
  await logAudit({
    userId: user.id,
    action: "DISPENSATION_CREATE",
    entity: "leave_requests",
    detail: {
      studentIds: targets.map((s) => s.id),
      skipped: skipped.map((s) => s.id),
      dateFrom: data.dateFrom,
      dateTo: data.dateTo,
      reason: data.reason,
    },
  });

  const skippedText = skipped.length
    ? `\n${skipped.length} siswa dilewati karena sudah punya izin/sakit/dispensasi pada tanggal tersebut: ${skipped.map((s) => s.name).join(", ")}.`
    : "";
  return { success: true, message: `Dispensasi dibuat untuk ${targets.length} siswa.${skippedText}` } satisfies FormState;
}

/** Membatalkan dispensasi yang salah input. Hanya pembuatnya atau Admin TU. */
export async function cancelDispensation(user: CurrentUser, formData: FormData) {
  const leaveId = parseId(String(formData.get("leaveId") ?? ""));
  const leave = leaveId
    ? await db.query.leaveRequests.findFirst({ where: { id: leaveId }, with: { student: { columns: { nis: true } } } })
    : undefined;
  if (!leave || leave.type !== "DISPENSASI") return fail(400, { message: "Dispensasi tidak ditemukan." } satisfies FormState);
  if (user.role !== "ADMIN" && leave.createdBy !== user.id) {
    return fail(400, { message: "Hanya pembuat dispensasi atau Admin TU yang bisa membatalkan." } satisfies FormState);
  }

  await db.delete(leaveRequests).where(eq(leaveRequests.id, leave.id));
  await logAudit({
    userId: user.id,
    action: "DISPENSATION_CANCEL",
    entity: "leave_requests",
    entityId: leave.id,
    detail: {
      studentId: leave.studentId,
      nis: leave.student.nis,
      dateFrom: isoDate(leave.dateFrom),
      dateTo: isoDate(leave.dateTo),
      reason: leave.reason,
    },
  });
  return { success: true, message: "Dispensasi dibatalkan." } satisfies FormState;
}

/**
 * Dispensasi terbaru beserta nama pembuatnya (D-01: pembuat bisa guru mana pun).
 * - `createdBy`: hanya dispensasi buatan pengguna ini.
 * - `classIds`: hanya siswa yang pada `date` terdaftar di salah satu kelas ini.
 */
async function findDispensations({ createdBy, classIds, date }: { createdBy?: number; classIds?: number[]; date: string }) {
  const rows = await db.query.leaveRequests.findMany({
    where: {
      type: "DISPENSASI",
      createdBy: createdBy ?? EmptyFilter,
      student: classIds ? { enrollments: { classId: { in: classIds }, ...enrolledOn(date) } } : EmptyFilter,
    },
    orderBy: { dateFrom: "desc", id: "desc" },
    limit: LIST_LIMIT,
    with: {
      student: {
        columns: { name: true, nis: true },
        with: { enrollments: { columns: { joinedAt: true, leftAt: true }, with: { class: { columns: { name: true } } } } },
      },
      creator: { columns: { username: true }, with: USER_NAME_WITH },
    },
  });
  // Kelas yang ditampilkan adalah kelas siswa pada tanggal dispensasi.
  return rows.map(({ creator, student: { enrollments, ...student }, ...d }) => {
    const className = enrollments.find((e) => enrollmentCovers(e, isoDate(d.dateFrom)))?.class.name ?? "-";
    return {
      id: d.id,
      dateFrom: d.dateFrom,
      dateTo: d.dateTo,
      reason: d.reason,
      createdBy: d.createdBy,
      student: { ...student, className },
      createdByName: userDisplayName(creator),
    };
  });
}

export type DispensationRow = Awaited<ReturnType<typeof findDispensations>>[number];

/**
 * - `createdBy`: hanya dispensasi buatan pengguna ini (halaman guru). Kosong = semua (Admin TU).
 * - `homeroomClasses`: kelas wali pengguna. Wali kelas melihat semua dispensasi siswa kelasnya,
 *   termasuk buatan guru lain, beserta nama pembuatnya (PU-15).
 */
export async function getDispensationPageData(
  kelas: string | null,
  { createdBy, homeroomClasses = [] }: { createdBy?: number; homeroomClasses?: { id: number }[] } = {},
) {
  const today = schoolNow().date;
  const classes = await getClasses();
  const selected = kelas === null ? undefined : classes.find((c) => c.name === kelas);
  const [students, dispensations, classDispensations] = await Promise.all([
    selected
      ? db.query.students.findMany({
          where: {
            status: "AKTIF",
            user: { isActive: true },
            enrollments: { classId: selected.id, ...enrolledOn(today) },
          },
          orderBy: { name: "asc" },
          columns: { id: true, nis: true, name: true },
        })
      : Promise.resolve([]),
    findDispensations({ createdBy, date: today }),
    homeroomClasses.length
      ? findDispensations({ classIds: homeroomClasses.map((c) => c.id), date: today })
      : Promise.resolve(null),
  ]);
  return {
    classNames: classes.map((c) => c.name),
    className: selected?.name,
    students,
    dispensations,
    classDispensations,
    today,
  };
}
