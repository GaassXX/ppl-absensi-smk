// S1-06: daftar orang tua (MG-10), dari src/app/admin/orang-tua/page.tsx.
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { currentClassNames } from "#lib/server/queries/academic.js";
import { childClassLabel } from "./parent.server.js";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const query = url.searchParams.get("q")?.trim() ?? "";
  const like = `%${query}%`;

  const parents = await db.query.parents.findMany({
    // `students: { some: ... }` di Prisma: di Drizzle filter relasi langsung menjadi `exists (...)`.
    where: query
      ? { OR: [{ name: { ilike: like } }, { user: { username: { ilike: like } } }, { students: { name: { ilike: like } } }] }
      : {},
    orderBy: { name: "asc" },
    columns: { id: true, name: true },
    with: {
      user: { columns: { username: true, isActive: true } },
      students: { columns: { id: true, name: true, status: true }, orderBy: { name: "asc" } },
    },
  });
  const classOf = await currentClassNames(parents.flatMap((p) => p.students.map((s) => s.id)));

  return {
    query,
    parents: parents.map((p) => ({
      id: p.id,
      name: p.name,
      user: p.user,
      children: p.students.map((s) => `${s.name} (${childClassLabel(s, classOf)})`),
    })),
  };
};
