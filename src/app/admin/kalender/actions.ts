"use server";

// MD-07: kalender sekolah (libur dan kegiatan). MD-09: kegiatan dengan guru penanggung jawab
// memiliki sesi absensi sendiri, dengan jam dan lokasi opsional.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { setFlash } from "@/lib/flash";
import { fieldError, invalidForm, type FormState } from "@/lib/forms";
import { dbDate, formatDayRange, rangeCovers } from "@/lib/academic";
import { timeToDate } from "@/lib/schedule-time";
import { eventSchema, type EventInput } from "@/lib/validation/calendar";

function readForm(formData: FormData) {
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
    dateFrom: new Date(`${v.dateFrom}T00:00:00Z`),
    dateTo: new Date(`${v.dateTo}T00:00:00Z`),
    teacherId: attendance ? v.teacherId! : null,
    startTime: attendance ? timeToDate(v.startTime!) : null,
    endTime: attendance ? timeToDate(v.endTime!) : null,
    latitude: location ? v.latitude!.toFixed(7) : null,
    longitude: location ? v.longitude!.toFixed(7) : null,
    radiusM: location ? v.radiusM! : null,
  };
}

type Validated =
  | { ok: false; error: FormState }
  | { ok: true; data: ReturnType<typeof toData>; classes: { id: number; name: string }[] };

async function validate(formData: FormData): Promise<Validated> {
  const parsed = eventSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, error: invalidForm(parsed.error, formData) };
  const v = parsed.data;

  // I4-08: kelas yang dipilih harus kelas di tahun ajaran tanggal kegiatan.
  const classIds = [...new Set(v.classIds)];
  let classes: { id: number; name: string }[] = [];
  if (classIds.length) {
    const year = await prisma.academicYear.findFirst({
      where: { startDate: { lte: dbDate(v.dateFrom) }, endDate: { gte: dbDate(v.dateFrom) } },
      select: { id: true, name: true, startDate: true, endDate: true },
    });
    if (!year) return { ok: false, error: fieldError("classIds", "Belum ada tahun ajaran untuk tanggal ini, jadi kelas tidak bisa dipilih.", formData) };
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
    classes = await prisma.schoolClass.findMany({ where: { id: { in: classIds }, academicYearId: year.id }, select: { id: true, name: true } });
    if (classes.length !== classIds.length) {
      return { ok: false, error: fieldError("classIds", `Sebagian kelas bukan kelas tahun ajaran ${year.name}. Pilih ulang kelasnya.`, formData) };
    }
  }
  if (parsed.data.type === "KEGIATAN" && parsed.data.teacherId) {
    const teacher = await prisma.teacher.findFirst({ where: { id: parsed.data.teacherId, user: { isActive: true } }, select: { id: true } });
    if (!teacher) return { ok: false, error: fieldError("teacherId", "Guru tidak ditemukan atau sudah nonaktif.", formData) };
  }
  return { ok: true, data: toData(v), classes };
}

function revalidateAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/guru", "layout");
  revalidatePath("/siswa", "layout");
  revalidatePath("/orang-tua", "layout");
}

const auditDetail = (d: ReturnType<typeof toData>, classes: { name: string }[]) => ({
  name: d.name,
  type: d.type,
  dateFrom: d.dateFrom.toISOString().slice(0, 10),
  dateTo: d.dateTo.toISOString().slice(0, 10),
  classNames: classes.map((c) => c.name),
  teacherId: d.teacherId,
  withLocation: d.latitude !== null,
});

function flashText(verb: string, d: ReturnType<typeof toData>, classes: { name: string }[]) {
  const who = classes.length ? `kelas ${classes.map((c) => c.name).join(", ")}` : "semua kelas";
  return `${d.type === "LIBUR" ? "Libur" : "Kegiatan"} "${d.name}" ${verb}: ${formatDayRange(d.dateFrom, d.dateTo)}, ${who}.`;
}

export async function createEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const result = await validate(formData);
  if (!result.ok) return result.error;

  const event = await prisma.schoolEvent.create({
    data: { ...result.data, classes: { create: result.classes.map((c) => ({ classId: c.id })) } },
  });
  await logAudit({ userId: admin.id, action: "EVENT_CREATE", entity: "school_events", entityId: event.id, detail: auditDetail(result.data, result.classes) });

  await setFlash(flashText("ditambahkan", result.data, result.classes));
  revalidateAll();
  redirect("/admin/kalender");
}

export async function updateEvent(eventId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const existing = await prisma.schoolEvent.findUnique({ where: { id: eventId }, include: { _count: { select: { sessions: true } } } });
  if (!existing) return { message: "Data kalender tidak ditemukan." };

  const result = await validate(formData);
  if (!result.ok) return result.error;
  if (existing._count.sessions > 0 && result.data.teacherId === null) {
    return fieldError("teacherId", "Kegiatan ini sudah punya sesi absensi, penanggung jawab tidak bisa dikosongkan.", formData);
  }

  await prisma.schoolEvent.update({
    where: { id: eventId },
    data: { ...result.data, classes: { deleteMany: {}, create: result.classes.map((c) => ({ classId: c.id })) } },
  });
  await logAudit({ userId: admin.id, action: "EVENT_UPDATE", entity: "school_events", entityId: eventId, detail: auditDetail(result.data, result.classes) });

  await setFlash(flashText("disimpan", result.data, result.classes));
  revalidateAll();
  redirect("/admin/kalender");
}

export async function deleteEvent(eventId: number): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const existing = await prisma.schoolEvent.findUnique({ where: { id: eventId }, include: { _count: { select: { sessions: true } } } });
  if (!existing) return { message: "Data kalender tidak ditemukan." };
  if (existing._count.sessions > 0) return { message: "Kegiatan yang sudah punya sesi absensi tidak bisa dihapus agar riwayat kehadiran tetap utuh." };

  await prisma.schoolEvent.delete({ where: { id: eventId } });
  await logAudit({
    userId: admin.id,
    action: "EVENT_DELETE",
    entity: "school_events",
    entityId: eventId,
    detail: { name: existing.name, type: existing.type, dateFrom: existing.dateFrom.toISOString().slice(0, 10) },
  });

  await setFlash(`"${existing.name}" dihapus dari kalender.`);
  revalidateAll();
  redirect("/admin/kalender");
}
