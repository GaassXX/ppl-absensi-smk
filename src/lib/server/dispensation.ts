// MD-06: dispensasi untuk siswa yang mengikuti kegiatan sekolah (MG-14), dari src/app/actions/dispensation.ts dan
// src/lib/queries/dispensation.ts. Berbeda dengan izin/sakit, dispensasi dibuat wali kelas atau Admin TU
// (bukan diajukan siswa), bisa untuk banyak siswa sekaligus, dan langsung disetujui sehingga siswa tidak dihitung
// alpa pada tanggal itu.
//
// D-01 (revisi 6 Desember 2026, dari hasil uji 3 Desember): guru hanya boleh membuat dispensasi untuk siswa kelas
// walinya. Admin TU untuk siswa kelas mana pun. Sebelumnya semua guru boleh, untuk siswa kelas mana pun.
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
import type { HomeroomClass } from "./homeroom.js";
import { getClasses } from "./queries/academic.js";
import { leaveRequests } from "./schema.js";
import { schoolNow } from "./school-time.js";
import { USER_NAME_WITH } from "./user-name.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const LIST_LIMIT = 100;

/** Pesan untuk guru yang bukan wali kelas, dipakai di halaman dan di action. */
export const NOT_HOMEROOM_MESSAGE =
  "Dispensasi dibuat oleh wali kelas siswa atau Admin TU. Jika siswa Anda ikut kegiatan, sampaikan ke wali kelasnya.";

/**
 * Membuat dispensasi untuk siswa yang dipilih.
 * - Admin TU: siswa kelas mana pun.
 * - Guru: `homeroomClasses` wajib diisi kelas walinya (dari requireTeacher). Semua siswa yang dipilih harus
 *   terdaftar di salah satu kelas itu hari ini. Jika ada yang tidak, seluruh kiriman ditolak.
 */
export async function createDispensation(user: CurrentUser, formData: FormData, homeroomClasses: HomeroomClass[] = []) {
  if (user.role !== "ADMIN" && homeroomClasses.length === 0) {
    return fail(403, { message: NOT_HOMEROOM_MESSAGE } satisfies FormState);
  }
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
  if (user.role !== "ADMIN") {
    // Kelas siswa hari ini, sama dengan daftar siswa yang ditampilkan di form.
    const inHomeroom = await db.query.students.findMany({
      where: {
        id: { in: ids },
        enrollments: { classId: { in: homeroomClasses.map((c) => c.id) }, ...enrolledOn(schoolNow().date) },
      },
      columns: { id: true },
    });
    if (inHomeroom.length < ids.length) {
      await logAudit({
        userId: user.id,
        action: "DISPENSATION_REJECTED",
        entity: "leave_requests",
        detail: { studentIds: ids.filter((id) => !inHomeroom.some((s) => s.id === id)), reason: "NOT_HOMEROOM" },
      });
      return fail(
        403,
        fieldError(
          "studentIds",
          `Anda hanya bisa membuat dispensasi untuk siswa kelas wali Anda (${homeroomClasses.map((c) => c.name).join(", ")}).`,
          formData,
        ),
      );
    }
  }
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
 * - Admin TU: tanpa pilihan. Semua kelas bisa dipilih, dan daftar berisi semua dispensasi terbaru.
 * - Guru: `createdBy` = pengguna ini, `homeroomClasses` = kelas walinya (boleh kosong). Hanya kelas wali yang bisa
 *   dipilih, dan langsung terpilih jika hanya satu. Wali kelas melihat semua dispensasi siswa kelasnya, termasuk
 *   buatan Admin TU, beserta nama pembuatnya (PU-15). `dispensations` hanya berisi buatannya sendiri yang tidak
 *   ada di daftar kelas itu, misalnya yang dibuat sebelum D-01 direvisi, agar tidak tampil dua kali.
 */
export async function getDispensationPageData(
  kelas: string | null,
  { createdBy, homeroomClasses }: { createdBy?: number; homeroomClasses?: HomeroomClass[] } = {},
) {
  const today = schoolNow().date;
  const classes = homeroomClasses ?? (await getClasses());
  const selected =
    kelas === null ? (homeroomClasses?.length === 1 ? homeroomClasses[0] : undefined) : classes.find((c) => c.name === kelas);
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
    homeroomClasses?.length
      ? findDispensations({ classIds: homeroomClasses.map((c) => c.id), date: today })
      : Promise.resolve(null),
  ]);
  const inClassList = new Set(classDispensations?.map((d) => d.id));
  return {
    classNames: classes.map((c) => c.name),
    className: selected?.name,
    students,
    dispensations: dispensations.filter((d) => !inClassList.has(d.id)),
    classDispensations,
    today,
  };
}
