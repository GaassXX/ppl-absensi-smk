// PU-14: template CSV untuk impor siswa (MG-12), dari src/app/admin/siswa/impor/template/route.ts.
// Hanya judul kolom, agar contoh tidak ikut terimpor. Route Handler Next.js (`route.ts`) menjadi `+server.ts`.
import { requireRole } from "#lib/server/auth.js";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const multiClass = url.searchParams.get("kolom") === "kelas";
  // nisn, jk (L/P), dan angkatan boleh dikosongkan (I4-05).
  const header = multiClass ? "nis,nama,kelas,nisn,jk" : "nis,nama,nisn,jk";
  const fileName = multiClass ? "template-impor-siswa-banyak-kelas.csv" : "template-impor-siswa.csv";

  // BOM (\uFEFF) agar Excel membaca file sebagai UTF-8 (nama dengan huruf khusus tetap utuh). Ditulis sebagai
  // kode escape, karena karakternya tidak terlihat di editor.
  return new Response(`\uFEFF${header}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
};
