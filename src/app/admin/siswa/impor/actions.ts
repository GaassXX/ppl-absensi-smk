"use server";

// Impor siswa dari CSV (S1-11, PU-14, I4-05). Semua baris divalidasi lebih dulu; jika ada satu baris
// yang salah, tidak ada data yang disimpan (all-or-nothing).
// Password awal setiap siswa adalah NIS-nya dan wajib diganti saat login pertama (D-02).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/password";
import { setFlash } from "@/lib/flash";
import { fieldError, formValues, type FormState } from "@/lib/forms";
import { dbDate, formatDay } from "@/lib/academic";
import { getCurrentAcademicYear } from "@/lib/queries/academic";
import { parseStudentCsv } from "@/lib/validation/student-import";
import { getImportYears } from "./data";

const MAX_BYTES = 512 * 1024;
const MAX_ERRORS_SHOWN = 10;

export async function importStudents(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const years = await getImportYears();
  const year = years.find((y) => String(y.id) === formData.get("academicYearId"));
  if (!year) return fieldError("academicYearId", "Pilih tahun ajaran yang sedang berjalan atau yang akan datang.", formData);
  const classInput = String(formData.get("classId") ?? "");
  const classForAll = classInput ? year.classes.find((c) => String(c.id) === classInput) : null;
  if (classInput && !classForAll) return fieldError("classId", `Kelas tidak ditemukan di tahun ajaran ${year.name}.`, formData);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fieldError("file", "Pilih file CSV.", formData);
  if (file.size > MAX_BYTES) return fieldError("file", "Ukuran file maksimal 512 KB.", formData);

  const parsed = parseStudentCsv(await file.text(), { classForAll, classes: year.classes });
  if (!parsed.ok) return fieldError("file", parsed.fileError, formData);
  const { rows: students } = parsed;
  const errors = [...parsed.errors];

  if (errors.length === 0) {
    const nisList = students.map((s) => s.nis);
    const nisnList = students.flatMap((s) => (s.nisn ? [s.nisn] : []));
    const [existingStudents, existingUsers, existingNisn] = await Promise.all([
      prisma.student.findMany({ where: { nis: { in: nisList } }, select: { nis: true } }),
      prisma.user.findMany({ where: { username: { in: nisList } }, select: { username: true } }),
      prisma.student.findMany({ where: { nisn: { in: nisnList } }, select: { nisn: true, name: true } }),
    ]);
    const taken = new Set([...existingStudents.map((s) => s.nis), ...existingUsers.map((u) => u.username)]);
    const nisnTaken = new Map(existingNisn.map((s) => [s.nisn, s.name]));
    for (const s of students) {
      if (taken.has(s.nis)) errors.push(`Baris ${s.line}: NIS ${s.nis} sudah terdaftar.`);
      if (s.nisn && nisnTaken.has(s.nisn)) errors.push(`Baris ${s.line}: NISN ${s.nisn} sudah dipakai ${nisnTaken.get(s.nisn)}.`);
    }
  }

  if (errors.length > 0) {
    const shown = errors.slice(0, MAX_ERRORS_SHOWN);
    const more = errors.length - shown.length;
    return {
      message: [
        `Impor dibatalkan, tidak ada data yang disimpan. Perbaiki ${errors.length} kesalahan berikut lalu unggah ulang:`,
        ...shown,
        ...(more > 0 ? [`...dan ${more} kesalahan lainnya.`] : []),
      ].join("\n"),
      values: formValues(formData),
    };
  }

  // Password awal = NIS, jadi hash dibuat per siswa. argon2 berjalan di thread pool Node.js,
  // sehingga Promise.all tetap dibatasi beberapa hash sekaligus (±1 detik untuk satu kelas).
  const hashes = await Promise.all(students.map((s) => hashPassword(s.nis)));
  const joinedAt = dbDate(year.joinDate);
  await prisma.$transaction(
    students.map((s, i) =>
      prisma.student.create({
        data: {
          nis: s.nis,
          nisn: s.nisn,
          name: s.name,
          gender: s.gender,
          entryYear: s.entryYear,
          user: { create: { username: s.nis, role: "STUDENT", passwordHash: hashes[i], mustChangePassword: true } },
          enrollments: { create: { classId: s.classId, joinedAt } },
        },
      }),
    ),
  );

  const classNames = [...new Set(students.map((s) => s.className))];
  await logAudit({
    userId: admin.id,
    action: "STUDENT_IMPORT",
    entity: "students",
    detail: {
      count: students.length,
      fileName: file.name,
      academicYear: year.name,
      classNames,
      joinedAt: year.joinDate,
      // Hanya penanda bahwa siswa wajib ganti password; password (= NIS) tidak dicatat.
      mustChangePassword: true,
    },
  });

  await setFlash(
    `${students.length} siswa diimpor ke ${classNames.join(", ")} (tahun ajaran ${year.name}) mulai ${formatDay(year.joinDate)}. ` +
      "Password awal setiap siswa adalah NIS-nya dan wajib diganti saat login pertama.",
  );
  revalidatePath("/admin", "layout");
  const current = await getCurrentAcademicYear();
  const yearParam = current?.id === year.id ? "" : `tahun=${year.id}&`;
  redirect(classNames.length === 1 ? `/admin/siswa?${yearParam}kelas=${encodeURIComponent(classNames[0])}` : `/admin/siswa?${yearParam}`);
}
