// MD-08: siswa yang alpa atau terlambat melebihi batas dalam periode yang diatur Admin TU (MG-14), dari
// src/app/bk/page.tsx.
import { and, count, eq, inArray } from "drizzle-orm";
import { formatLeaveRange } from "#lib/attendance/labels.js";
import { addDays, getAttentionList } from "#lib/server/attendance/report.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { getClasses } from "#lib/server/queries/academic.js";
import { counselingNotes } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { getAttentionSettings } from "#lib/server/settings.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireRole(locals, "COUNSELOR");
  const [settings, classes] = await Promise.all([getAttentionSettings(), getClasses()]);
  const kelas = url.searchParams.get("kelas");
  const selected = kelas === null ? undefined : classes.find((c) => c.name === kelas);
  const to = schoolNow().date;
  const from = addDays(to, -(settings.periodDays - 1));

  const rows = await getAttentionList(selected ? [selected.id] : null, from, to, settings);
  // Catatan yang masih dalam proses per siswa. `groupBy` Prisma menjadi select dengan `.groupBy()` (pola MG-11).
  const openNotes = rows.length
    ? await db
        .select({ studentId: counselingNotes.studentId, count: count() })
        .from(counselingNotes)
        .where(
          and(
            inArray(
              counselingNotes.studentId,
              rows.map((r) => r.id),
            ),
            eq(counselingNotes.status, "DIPROSES"),
          ),
        )
        .groupBy(counselingNotes.studentId)
    : [];
  const openByStudent = new Map(openNotes.map((n) => [n.studentId, n.count]));
  const range = formatLeaveRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));

  return {
    // Bukan `title`: nama itu dipakai layout utama untuk judul tab browser.
    heading: `Halo, ${user.name}`,
    description: `Siswa perlu perhatian: alpa ≥ ${settings.alpaMin} kali atau terlambat ≥ ${settings.lateMin} kali dalam ${settings.periodDays} hari terakhir (${range}). Batas diatur oleh Admin TU.`,
    classNames: classes.map((c) => c.name),
    className: selected?.name ?? "",
    period: `dari=${from}&sampai=${to}`,
    rows: rows.map((r) => ({
      id: r.id,
      nis: r.nis,
      name: r.name,
      classId: r.classId,
      className: r.className,
      counts: {
        ALPA: r.counts.ALPA,
        TERLAMBAT: r.counts.TERLAMBAT,
        izinSakit: r.counts.IZIN + r.counts.SAKIT,
        percent: r.counts.percent,
      },
      reasons: r.reasons,
      openNotes: openByStudent.get(r.id) ?? 0,
    })),
  };
};
