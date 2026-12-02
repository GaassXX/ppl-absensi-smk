// Template CSV untuk impor siswa (PU-14). Hanya judul kolom, agar contoh tidak ikut terimpor.
import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/dal";

export async function GET(request: NextRequest) {
  await requireRole("ADMIN");
  const multiClass = request.nextUrl.searchParams.get("kolom") === "kelas";
  const header = multiClass ? "nis,nama,kelas" : "nis,nama";
  const fileName = multiClass ? "template-impor-siswa-banyak-kelas.csv" : "template-impor-siswa.csv";

  // BOM agar Excel membaca file sebagai UTF-8 (nama dengan huruf khusus tetap utuh).
  return new Response(`﻿${header}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
