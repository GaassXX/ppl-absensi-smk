// MD-10: semua catatan tindak lanjut BK (MG-14), dari src/app/bk/catatan/page.tsx.
import type { CounselingStatus } from "#lib/enums.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { currentClassNames } from "#lib/server/queries/academic.js";
import type { PageServerLoad } from "./$types";

const TABS: { value: CounselingStatus | "SEMUA"; label: string }[] = [
  { value: "DIPROSES", label: "Dalam proses" },
  { value: "SELESAI", label: "Selesai" },
  { value: "SEMUA", label: "Semua" },
];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "COUNSELOR");
  const status = url.searchParams.get("status");
  const current = TABS.find((t) => t.value === status)?.value ?? "DIPROSES";

  const notes = await db.query.counselingNotes.findMany({
    where: current === "SEMUA" ? {} : { status: current },
    orderBy: { date: "desc", id: "desc" },
    limit: 200,
    columns: { id: true, date: true, note: true, status: true, studentId: true },
    with: { student: { columns: { id: true, name: true, nis: true } }, counselor: { columns: { name: true } } },
  });
  const classNames = await currentClassNames([...new Set(notes.map((n) => n.studentId))]);

  return {
    tabs: TABS,
    current,
    notes: notes.map((n) => ({ ...n, className: classNames.get(n.studentId) ?? null })),
  };
};
