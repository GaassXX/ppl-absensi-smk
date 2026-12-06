// S1-11, PU-14, I4-05: impor siswa dari CSV (MG-12), dari src/app/admin/siswa/impor/ (page.tsx, data.ts, actions.ts).
// Semua baris divalidasi lebih dulu; jika ada satu baris yang salah, tidak ada data yang disimpan (all-or-nothing).
// Password awal setiap siswa adalah NIS-nya dan wajib diganti saat login pertama (D-02).
import { fail, redirect } from "@sveltejs/kit";
import { compareClasses, dbDate, formatDay, startYearOf } from "#lib/academic.js";
import { joinDateFor } from "#lib/enrollment.js";
import { fieldError, formValues, type FormState } from "#lib/forms.js";
import { logAudit } from "#lib/server/audit.js";
import { requireRole } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { setFlash } from "#lib/server/flash.js";
import { hashPassword } from "#lib/server/password.js";
import { getCurrentAcademicYear } from "#lib/server/queries/academic.js";
import { classEnrollments, students, users } from "#lib/server/schema.js";
import { schoolNow } from "#lib/server/school-time.js";
import { parseStudentCsv } from "#lib/validation/student-import.js";
import type { ImportYear } from "./import-form.svelte";
import type { Actions, PageServerLoad } from "./$types";

/** Sama dengan aplikasi lama. Batas kiriman server (BODY_SIZE_LIMIT) harus lebih besar, lihat .env.example. */
const MAX_BYTES = 512 * 1024;
const MAX_ERRORS_SHOWN = 10;

/** Tahun ajaran yang belum selesai beserta kelasnya. Siswa baru kelas X otomatis berangkatan tahun mulai tahun ajaran. */
async function getImportYears(): Promise<ImportYear[]> {
  const today = schoolNow().date;
  const years = await db.query.academicYears.findMany({
    where: { endDate: { gte: dbDate(today) } },
    orderBy: { startDate: "asc" },
    columns: { id: true, name: true, startDate: true, endDate: true },
    with: { classes: { columns: { id: true, name: true, grade: true } } },
  });
  return years.map((y) => ({
    id: y.id,
    name: y.name,
    joinDate: joinDateFor(y, today)!,
    classes: y.classes
      .sort(compareClasses)
      .map((c) => ({ id: c.id, name: c.name, defaultEntryYear: c.grade === 10 ? startYearOf(y.name) : null })),
  }));
}

export const load: PageServerLoad = async ({ locals, url }) => {
  requireRole(locals, "ADMIN");
  const years = await getImportYears();
  // Kelas awal dari daftar siswa yang sedang difilter (`?kelas=<id kelas>`).
  const kelas = url.searchParams.get("kelas");
  const defaultYear = years.find((y) => y.classes.some((c) => String(c.id) === kelas)) ?? years[0];
  return {
    years,
    defaultYear: defaultYear && defaultYear.classes.length > 0 ? defaultYear.id : null,
    defaultClassId: defaultYear?.classes.find((c) => String(c.id) === kelas)?.id,
  };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const admin = requireRole(locals, "ADMIN");
    const formData = await request.formData();

    const years = await getImportYears();
    const year = years.find((y) => String(y.id) === formData.get("academicYearId"));
    if (!year) {
      return fail(400, fieldError("academicYearId", "Pilih tahun ajaran yang sedang berjalan atau yang akan datang.", formData));
    }
    const classInput = String(formData.get("classId") ?? "");
    const classForAll = classInput ? year.classes.find((c) => String(c.id) === classInput) : null;
    if (classInput && !classForAll) {
      return fail(400, fieldError("classId", `Kelas tidak ditemukan di tahun ajaran ${year.name}.`, formData));
    }

    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return fail(400, fieldError("file", "Pilih file CSV.", formData));
    if (file.size > MAX_BYTES) return fail(400, fieldError("file", "Ukuran file maksimal 512 KB.", formData));

    const parsed = parseStudentCsv(await file.text(), { classForAll, classes: year.classes });
    if (!parsed.ok) return fail(400, fieldError("file", parsed.fileError, formData));
    const { rows } = parsed;
    const errors = [...parsed.errors];

    if (errors.length === 0) {
      const nisList = rows.map((s) => s.nis);
      const nisnList = rows.flatMap((s) => (s.nisn ? [s.nisn] : []));
      const [existingStudents, existingUsers, existingNisn] = await Promise.all([
        db.query.students.findMany({ where: { nis: { in: nisList } }, columns: { nis: true } }),
        db.query.users.findMany({ where: { username: { in: nisList } }, columns: { username: true } }),
        db.query.students.findMany({ where: { nisn: { in: nisnList } }, columns: { nisn: true, name: true } }),
      ]);
      const taken = new Set([...existingStudents.map((s) => s.nis), ...existingUsers.map((u) => u.username)]);
      const nisnTaken = new Map(existingNisn.map((s) => [s.nisn, s.name]));
      for (const s of rows) {
        if (taken.has(s.nis)) errors.push(`Baris ${s.line}: NIS ${s.nis} sudah terdaftar.`);
        if (s.nisn && nisnTaken.has(s.nisn))
          errors.push(`Baris ${s.line}: NISN ${s.nisn} sudah dipakai ${nisnTaken.get(s.nisn)}.`);
      }
    }

    if (errors.length > 0) {
      const shown = errors.slice(0, MAX_ERRORS_SHOWN);
      const more = errors.length - shown.length;
      return fail(400, {
        message: [
          `Impor dibatalkan, tidak ada data yang disimpan. Perbaiki ${errors.length} kesalahan berikut lalu unggah ulang:`,
          ...shown,
          ...(more > 0 ? [`...dan ${more} kesalahan lainnya.`] : []),
        ].join("\n"),
        values: formValues(formData),
      } satisfies FormState);
    }

    // Password awal = NIS, jadi hash dibuat per siswa. argon2 berjalan di thread pool Node.js,
    // sehingga Promise.all tetap dibatasi beberapa hash sekaligus (±1 detik untuk satu kelas).
    const hashes = await Promise.all(rows.map((s) => hashPassword(s.nis)));
    const joinedAt = dbDate(year.joinDate);
    // Prisma: `$transaction([...])` berisi satu `create` bersarang per siswa (akun, data siswa, riwayat kelas).
    // Di Drizzle cukup tiga insert banyak baris dalam satu transaksi. Id hasil insert dicocokkan lewat NIS,
    // bukan urutan baris, karena PostgreSQL tidak menjanjikan urutan hasil `returning`.
    await db.transaction(async (tx) => {
      const createdUsers = await tx
        .insert(users)
        .values(
          rows.map((s, i) => ({ username: s.nis, role: "STUDENT" as const, passwordHash: hashes[i], mustChangePassword: true })),
        )
        .returning({ id: users.id, username: users.username });
      const userIdByNis = new Map(createdUsers.map((u) => [u.username, u.id]));
      const createdStudents = await tx
        .insert(students)
        .values(
          rows.map((s) => ({
            userId: userIdByNis.get(s.nis)!,
            nis: s.nis,
            nisn: s.nisn,
            name: s.name,
            gender: s.gender,
            entryYear: s.entryYear,
          })),
        )
        .returning({ id: students.id, nis: students.nis });
      const studentIdByNis = new Map(createdStudents.map((s) => [s.nis, s.id]));
      await tx
        .insert(classEnrollments)
        .values(rows.map((s) => ({ studentId: studentIdByNis.get(s.nis)!, classId: s.classId, joinedAt })));
    });

    const classNames = [...new Set(rows.map((s) => s.className))];
    await logAudit({
      userId: admin.id,
      action: "STUDENT_IMPORT",
      entity: "students",
      detail: {
        count: rows.length,
        fileName: file.name,
        academicYear: year.name,
        classNames,
        joinedAt: year.joinDate,
        // Hanya penanda bahwa siswa wajib ganti password; password (= NIS) tidak dicatat.
        mustChangePassword: true,
      },
    });

    setFlash(
      `${rows.length} siswa diimpor ke ${classNames.join(", ")} (tahun ajaran ${year.name}) mulai ${formatDay(year.joinDate)}. ` +
        "Password awal setiap siswa adalah NIS-nya dan wajib diganti saat login pertama.",
    );
    const current = await getCurrentAcademicYear();
    const yearParam = current?.id === year.id ? "" : `tahun=${year.id}&`;
    redirect(
      303,
      classNames.length === 1
        ? `/admin/siswa?${yearParam}kelas=${encodeURIComponent(classNames[0])}`
        : `/admin/siswa?${yearParam}`,
    );
  },
};
