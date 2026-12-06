// MD-07: kalender sekolah (libur dan kegiatan). MD-09: kegiatan dengan guru penanggung jawab memiliki
// sesi absensi sendiri, dengan jam dan lokasi opsional (MG-11). Dari src/app/admin/kalender/actions.ts
// dan form-data.ts: bagian yang dipakai halaman tambah dan ubah.
import { compareClasses, dbDate, formatDayRange, isoDate, rangeCovers } from "#lib/academic.js";
import { fieldError, invalidForm, type FormState } from "#lib/forms.js";
import { db } from "#lib/server/db.js";
import { getTeacherOptions } from "#lib/server/queries/master-data.js";
import { timeToDate } from "#lib/schedule-time.js";
import { eventSchema, type EventInput } from "#lib/validation/calendar.js";
import type { YearClasses } from "./event-form.svelte";

function readEventForm(formData: FormData) {
  const field = (name: string) => formData.get(name);
  return {
    name: field("name"),
    type: field("type"),
    dateFrom: field("dateFrom"),
    dateTo: field("dateTo"),
    classIds: formData.getAll("classIds"),
    teacherId: field("teacherId"),
    startTime: field("startTime"),
    endTime: field("endTime"),
    latitude: field("latitude"),
    longitude: field("longitude"),
    radiusM: field("radiusM"),
  };
}

/** Data yang disimpan. Libur dan kegiatan tanpa penanggung jawab tidak menyimpan isian absensi. */
function toData(v: EventInput) {
  const attendance = v.type === "KEGIATAN" && !!v.teacherId;
  const location = attendance && v.latitude !== undefined && v.longitude !== undefined && v.radiusM !== undefined;
  return {
    name: v.name,
    type: v.type,
    dateFrom: dbDate(v.dateFrom),
    dateTo: dbDate(v.dateTo),
    teacherId: attendance ? v.teacherId! : null,
    startTime: attendance ? timeToDate(v.startTime!) : null,
    endTime: attendance ? timeToDate(v.endTime!) : null,
    // Kolom koordinat dibaca dan ditulis sebagai angka (Prisma: teks Decimal), dibulatkan ke 7 angka desimal.
    latitude: location ? Number(v.latitude!.toFixed(7)) : null,
    longitude: location ? Number(v.longitude!.toFixed(7)) : null,
    radiusM: location ? v.radiusM! : null,
  };
}

export type EventData = ReturnType<typeof toData>;

type Validated = { ok: false; error: FormState } | { ok: true; data: EventData; classes: { id: number; name: string }[] };

export async function validateEvent(formData: FormData): Promise<Validated> {
  const parsed = eventSchema.safeParse(readEventForm(formData));
  if (!parsed.success) return { ok: false, error: invalidForm(parsed.error, formData) };
  const v = parsed.data;

  // I4-08: kelas yang dipilih harus kelas di tahun ajaran tanggal kegiatan.
  const classIds = [...new Set(v.classIds)];
  let classes: { id: number; name: string }[] = [];
  if (classIds.length) {
    const year = await db.query.academicYears.findFirst({
      where: { startDate: { lte: dbDate(v.dateFrom) }, endDate: { gte: dbDate(v.dateFrom) } },
      columns: { id: true, name: true, startDate: true, endDate: true },
    });
    if (!year) {
      return {
        ok: false,
        error: fieldError("classIds", "Belum ada tahun ajaran untuk tanggal ini, jadi kelas tidak bisa dipilih.", formData),
      };
    }
    if (!rangeCovers(year, v.dateTo)) {
      return {
        ok: false,
        error: fieldError(
          "dateTo",
          `Jika kelas dipilih, tanggal harus di dalam tahun ajaran ${year.name} (${formatDayRange(year.startDate, year.endDate)}). Pisahkan menjadi dua entri.`,
          formData,
        ),
      };
    }
    classes = await db.query.classes.findMany({
      where: { id: { in: classIds }, academicYearId: year.id },
      columns: { id: true, name: true },
    });
    if (classes.length !== classIds.length) {
      return {
        ok: false,
        error: fieldError("classIds", `Sebagian kelas bukan kelas tahun ajaran ${year.name}. Pilih ulang kelasnya.`, formData),
      };
    }
  }
  if (v.type === "KEGIATAN" && v.teacherId) {
    const teacher = await db.query.teachers.findFirst({
      where: { id: v.teacherId, user: { isActive: true } },
      columns: { id: true },
    });
    if (!teacher) return { ok: false, error: fieldError("teacherId", "Guru tidak ditemukan atau sudah nonaktif.", formData) };
  }
  return { ok: true, data: toData(v), classes };
}

export const eventAuditDetail = (d: EventData, classes: { name: string }[]) => ({
  name: d.name,
  type: d.type,
  dateFrom: d.dateFrom.toISOString().slice(0, 10),
  dateTo: d.dateTo.toISOString().slice(0, 10),
  classNames: classes.map((c) => c.name),
  teacherId: d.teacherId,
  withLocation: d.latitude !== null,
});

export function eventFlashText(verb: string, d: EventData, classes: { name: string }[]) {
  const who = classes.length ? `kelas ${classes.map((c) => c.name).join(", ")}` : "semua kelas";
  return `${d.type === "LIBUR" ? "Libur" : "Kegiatan"} "${d.name}" ${verb}: ${formatDayRange(d.dateFrom, d.dateTo)}, ${who}.`;
}

/** Pilihan untuk form libur/kegiatan (I4-08). Pemanggil wajib sudah memanggil requireRole("ADMIN"). */
export async function getEventFormData(teacherId?: number | null) {
  const [years, teachers] = await Promise.all([
    db.query.academicYears.findMany({
      orderBy: { startDate: "asc" },
      columns: { id: true, name: true, startDate: true, endDate: true },
      with: { classes: { columns: { id: true, name: true, grade: true } } },
    }),
    getTeacherOptions(),
  ]);

  const yearClasses: YearClasses[] = years.map((y) => ({
    id: y.id,
    name: y.name,
    startDate: isoDate(y.startDate),
    endDate: isoDate(y.endDate),
    classes: y.classes.sort(compareClasses),
  }));

  // Guru nonaktif tidak ada di pilihan; tetap tampilkan penanggung jawab kegiatan yang sedang diubah.
  let teacherOptions = teachers;
  if (teacherId && !teachers.some((t) => t.value === teacherId)) {
    const teacher = await db.query.teachers.findFirst({ where: { id: teacherId }, columns: { name: true } });
    if (teacher) teacherOptions = [{ value: teacherId, label: `${teacher.name} (nonaktif)` }, ...teachers];
  }

  return { years: yearClasses, teacherOptions };
}
