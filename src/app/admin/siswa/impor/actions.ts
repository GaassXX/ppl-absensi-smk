"use server";

// Impor siswa dari CSV (S1-11, PU-14). Semua baris divalidasi lebih dulu; jika ada satu baris
// yang salah, tidak ada data yang disimpan (all-or-nothing).
// Password awal setiap siswa adalah NIS-nya dan wajib diganti saat login pertama (D-02).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/password";
import { fieldError, formValues, type FormState } from "@/lib/forms";
import { normalizeClassName, parseStudentCsv } from "@/lib/validation/student-import";

const MAX_BYTES = 512 * 1024;
const MAX_ERRORS_SHOWN = 10;

export async function importStudents(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");

  const classInput = String(formData.get("className") ?? "").trim();
  const classForAll = classInput ? normalizeClassName(classInput) : null;
  if (classInput && !classForAll) {
    return fieldError("className", "Kelas hanya berisi huruf, angka, spasi, atau tanda hubung. Contoh: XI RPL 1.", formData);
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fieldError("file", "Pilih file CSV.", formData);
  if (file.size > MAX_BYTES) return fieldError("file", "Ukuran file maksimal 512 KB.", formData);

  const parsed = parseStudentCsv(await file.text(), classForAll);
  if (!parsed.ok) return fieldError("file", parsed.fileError, formData);
  const { rows: students } = parsed;
  const errors = [...parsed.errors];

  if (errors.length === 0) {
    const nisList = students.map((s) => s.nis);
    const [existingStudents, existingUsers] = await Promise.all([
      prisma.student.findMany({ where: { nis: { in: nisList } }, select: { nis: true } }),
      prisma.user.findMany({ where: { username: { in: nisList } }, select: { username: true } }),
    ]);
    const taken = new Set([...existingStudents.map((s) => s.nis), ...existingUsers.map((u) => u.username)]);
    for (const s of students) {
      if (taken.has(s.nis)) errors.push(`Baris ${s.line}: NIS ${s.nis} sudah terdaftar.`);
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
  await prisma.$transaction(
    students.map((s, i) =>
      prisma.student.create({
        data: {
          nis: s.nis,
          name: s.name,
          className: s.className,
          user: { create: { username: s.nis, role: "STUDENT", passwordHash: hashes[i], mustChangePassword: true } },
        },
      }),
    ),
  );

  await logAudit({
    userId: admin.id,
    action: "STUDENT_IMPORT",
    entity: "students",
    detail: {
      count: students.length,
      fileName: file.name,
      classNames: [...new Set(students.map((s) => s.className))],
      // Hanya penanda bahwa siswa wajib ganti password; password (= NIS) tidak dicatat.
      mustChangePassword: true,
    },
  });

  revalidatePath("/admin", "layout");
  const target = classForAll ?? (new Set(students.map((s) => s.className)).size === 1 ? students[0].className : null);
  redirect(target ? `/admin/siswa?kelas=${encodeURIComponent(target)}` : "/admin/siswa");
}
