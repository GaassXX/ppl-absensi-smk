// MD-08: daftar akun Guru BK (MG-10), dari src/app/admin/bk/page.tsx.
import { eq } from "drizzle-orm";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { counselingNotes } from "#lib/server/schema.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  requireRole(locals, "ADMIN");
  const counselors = await db.query.counselors.findMany({
    orderBy: { name: "asc" },
    columns: { id: true, nip: true, name: true },
    with: { user: { columns: { username: true, isActive: true } } },
    extras: { noteCount: (t) => db.$count(counselingNotes, eq(counselingNotes.counselorId, t.id)) },
  });
  return { counselors };
};
