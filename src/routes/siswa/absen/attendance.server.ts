// Absen masuk dan absen selesai siswa (FR-05 sampai FR-10, FR-17, NFR-03, NFR-06; MG-13), dari
// src/app/siswa/absen/actions.ts. Semua keputusan diambil di server memakai waktu server; data dari browser
// hanya token QR dan posisi GPS, dan keduanya divalidasi ulang di sini.
//
// Absen selesai menggantikan pemantauan lokasi berkala: dibuka setelah 2/3 pelajaran berlalu dan divalidasi
// GPS lagi, sehingga membuktikan siswa masih di sekolah menjelang akhir pelajaran.
//
// Di aplikasi lama ini Server Action yang dipanggil langsung dari komponen dengan objek JSON. Di sini menjadi
// action `kirim` di +page.server.ts, yang dikirim komponen dengan `fetch` + `deserialize` (lihat attendance-flow.svelte).
import { eq } from "drizzle-orm";
import { z } from "zod";
import { isoDate } from "#lib/academic.js";
import { checkLocation } from "#lib/attendance/geo.js";
import { attendancePhase, attendanceStatus, isSessionOpen } from "#lib/attendance/rules.js";
import {
  SESSION_SOURCE_WITH,
  classLabel,
  includesClass,
  sessionClasses,
  sessionKind,
  sessionTitle,
} from "#lib/attendance/source.js";
import { config } from "#lib/server/config.js";
import { checkCheckoutConfirm, checkQrCode, checkoutConfirmCode, parseQrCode } from "#lib/server/attendance/qr-code.js";
import { getSessionLocation, lessonTimes } from "#lib/server/attendance/session.js";
import { logAudit, type AuditDetail } from "#lib/server/audit.js";
import type { CurrentUser } from "#lib/server/auth.js";
import { db } from "#lib/server/db.js";
import { isUniqueViolation } from "#lib/server/db-errors.js";
import { getStudentClassOn } from "#lib/server/queries/academic.js";
import { getSessionRules } from "#lib/server/settings.js";
import { attendance, attendanceEvents } from "#lib/server/schema.js";
import { formatTime } from "#lib/time.js";

const inputSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().max(100_000),
  mode: z.enum(["auto", "checkout"]),
});

/** Angka dari isian form. Isian kosong menjadi NaN (ditolak zod), bukan 0 seperti `Number("")`. */
function numberField(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
}

export type ErrorCode =
  | "INVALID_INPUT"
  | "INVALID_QR"
  | "QR_EXPIRED"
  | "SESSION_ENDED"
  | "WRONG_CLASS"
  | "NO_LOCATION"
  | "ACCURACY"
  | "OUTSIDE"
  | "CHECK_IN_CLOSED"
  | "CHECKOUT_CLOSED"
  | "ALREADY_CHECKED_OUT";

/** Nama absen kedua: "absen selesai" untuk pelajaran dan kegiatan, "absen pulang" untuk absen harian (D-28). */
export type CheckoutName = "absen selesai" | "absen pulang";

export type AttendanceResult =
  | {
      kind: "checked_in";
      checkoutName: CheckoutName;
      status: "HADIR" | "TERLAMBAT";
      time: string;
      subject: string;
      checkoutOpensAt: string;
      /** Batas tepat waktu (jam:menit:detik), untuk menjelaskan status Terlambat (PU-04). */
      onTimeUntil: string;
    }
  | {
      kind: "already_checked_in";
      checkoutName: CheckoutName;
      status: "HADIR" | "TERLAMBAT";
      time: string;
      subject: string;
      checkoutOpensAt: string;
    }
  | { kind: "checkout_not_yet"; checkoutName: CheckoutName; checkInTime: string; subject: string; checkoutOpensAt: string }
  | {
      kind: "confirm_checkout";
      checkoutName: CheckoutName;
      checkInTime: string;
      subject: string;
      /** Dikirim tombol "Ya, absen selesai" sebagai pengganti isi QR, yang mungkin sudah berganti (I4-21). */
      confirmToken: string;
    }
  | { kind: "checked_out"; checkoutName: CheckoutName; time: string; subject: string }
  | { kind: "error"; code: ErrorCode; message: string; retry: "location" | "scan" | "none" };

function fail(code: ErrorCode, message: string, retry: "location" | "scan" | "none"): AttendanceResult {
  return { kind: "error", code, message, retry };
}

/** Pemanggil wajib sudah memanggil requireRole(locals, "STUDENT"). */
const INVALID_QR_MESSAGE = "QR Code tidak dikenali. Pastikan Anda memindai QR dari layar guru.";
const QR_EXPIRED_MESSAGE = "QR Code sudah berganti. Pindai lagi QR yang sedang tampil di layar guru, jangan dari foto.";

/**
 * Link QR yang dibuka lewat aplikasi kamera HP (`/siswa/absen?t=...`) diperiksa saat halaman dimuat, supaya
 * siswa tidak diminta izin lokasi dulu untuk QR yang pasti ditolak. Mengembalikan pesan penolakan, atau `null`
 * jika QR masih berlaku. Pemeriksaan lengkap (kelas, jam, lokasi) tetap di submitAttendance.
 */
export async function checkQrLink(user: CurrentUser, token: string): Promise<string | null> {
  const code = parseQrCode(token);
  const session = code
    ? await db.query.attendanceSessions.findFirst({ where: { id: code.sessionId }, columns: { id: true, qrToken: true } })
    : undefined;
  const qr = code && session ? checkQrCode(code, session) : "invalid";
  if (qr === "ok") return null;
  await logAudit({
    userId: user.id,
    action: "ATTENDANCE_REJECTED",
    entity: "attendance_sessions",
    detail: qr === "expired" ? { code: "QR_EXPIRED", sessionId: session?.id } : { code: "INVALID_QR" },
  });
  return qr === "expired" ? QR_EXPIRED_MESSAGE : INVALID_QR_MESSAGE;
}

export async function submitAttendance(user: CurrentUser, formData: FormData): Promise<AttendanceResult> {
  const now = new Date(); // waktu server, bukan waktu perangkat siswa (NFR-03)

  const parsed = inputSchema.safeParse({
    token: formData.get("token"),
    latitude: numberField(formData.get("latitude")),
    longitude: numberField(formData.get("longitude")),
    accuracy: numberField(formData.get("accuracy")),
    mode: formData.get("mode"),
  });
  if (!parsed.success) return fail("INVALID_INPUT", "Data absensi tidak lengkap. Scan ulang QR Code.", "scan");
  const input = parsed.data;

  const student = await db.query.students.findFirst({ where: { userId: user.id }, columns: { id: true } });
  if (!student) return fail("INVALID_INPUT", "Data siswa tidak ditemukan.", "none");

  const reject = async (
    code: ErrorCode,
    message: string,
    retry: "location" | "scan" | "none",
    detail: { [key: string]: AuditDetail } = {},
  ) => {
    // Disimpan sebagai jejak untuk menelusuri kecurangan (misalnya fake GPS). Koordinat asli
    // sengaja tidak disimpan karena data lokasi siswa di bawah umur bersifat sensitif.
    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_REJECTED",
      entity: "attendance_sessions",
      detail: { code, ...detail },
    });
    return fail(code, message, retry);
  };

  // 1. Isi QR dan sesi. QR berganti setiap 30 detik (I4-21); tombol "Ya, absen selesai" mengirim tiket buatan server.
  const code = parseQrCode(input.token);
  const session = code
    ? await db.query.attendanceSessions.findFirst({ where: { id: code.sessionId }, with: SESSION_SOURCE_WITH })
    : undefined;
  const qr =
    !code || !session
      ? "invalid"
      : input.mode === "checkout"
        ? checkCheckoutConfirm(code, session, student.id, now)
        : checkQrCode(code, session, now);
  if (qr === "invalid" || !session) return reject("INVALID_QR", INVALID_QR_MESSAGE, "scan");
  const sessionInfo = { sessionId: session.id };
  if (qr === "expired") {
    return reject(
      "QR_EXPIRED",
      input.mode === "checkout"
        ? "Waktu konfirmasi absen selesai sudah habis. Pindai lagi QR yang sedang tampil di layar guru."
        : QR_EXPIRED_MESSAGE,
      "scan",
      sessionInfo,
    );
  }
  const classes = sessionClasses(session);

  // 2. Kelas siswa pada tanggal sesi harus termasuk peserta sesi (kelas pada jadwal, atau kelas yang ikut kegiatan)
  const studentClass = await getStudentClassOn(student.id, isoDate(session.sessionDate));
  if (!studentClass || !includesClass(classes, studentClass.id)) {
    const mine = studentClass ? `Anda terdaftar di ${studentClass.name}` : "Anda belum terdaftar di kelas mana pun";
    return reject("WRONG_CLASS", `QR Code ini untuk kelas ${classLabel(classes)}, sedangkan ${mine}.`, "none", sessionInfo);
  }

  // 3. Sesi masih berlaku (dicek terhadap waktu server)
  if (!isSessionOpen(session, now)) {
    return reject("SESSION_ENDED", "Sesi absensi ini sudah ditutup atau kedaluwarsa. Hubungi guru Anda.", "none", sessionInfo);
  }

  // 4. Tahap absen: masuk hanya sampai jam selesai; selesai hanya setelah 2/3 pelajaran
  const tz = config.timezone;
  const subject = `${sessionTitle(session)} (${classLabel(classes)})`;
  const times = lessonTimes(session, await getSessionRules());
  const daily = sessionKind(session) === "HARIAN";
  const checkoutName: CheckoutName = daily ? "absen pulang" : "absen selesai";
  const checkoutOpensAt = formatTime(times.opensAt, tz);
  const findExisting = () => db.query.attendance.findFirst({ where: { sessionId: session.id, studentId: student.id } });
  const existing = await findExisting();
  if (existing?.checkOutAt) {
    return fail(
      "ALREADY_CHECKED_OUT",
      `Anda sudah ${checkoutName} pukul ${formatTime(existing.checkOutAt, tz)} ${daily ? "hari ini" : "di pelajaran ini"}.`,
      "none",
    );
  }
  const phase = attendancePhase(now, times, times, !!existing);
  if (phase === "WAIT_CHECKOUT") {
    // Belum waktunya: tidak perlu memeriksa lokasi, cukup beri tahu kapan absen selesai dibuka.
    return {
      kind: "checkout_not_yet",
      checkoutName,
      checkInTime: formatTime(existing!.checkInAt!, tz),
      subject,
      checkoutOpensAt,
    };
  }
  if (phase === "CLOSED") {
    return existing
      ? reject(
          "CHECKOUT_CLOSED",
          `Waktu ${checkoutName} sudah lewat (sampai pukul ${formatTime(times.closesAt, tz)}).`,
          "none",
          sessionInfo,
        )
      : reject(
          "CHECK_IN_CLOSED",
          daily
            ? "Jam pulang sudah lewat, absen pagi ditutup. Hubungi wali kelas Anda."
            : "Jam pelajaran sudah selesai, absen masuk ditutup. Hubungi guru Anda.",
          "none",
          sessionInfo,
        );
  }

  // 5. Lokasi: akurasi lalu radius (geofencing). Kegiatan di luar sekolah memakai lokasinya sendiri.
  const school = await getSessionLocation(session);
  if (!school) return fail("NO_LOCATION", "Lokasi sekolah belum diatur. Hubungi Admin TU.", "none");

  const location = checkLocation(
    { latitude: input.latitude, longitude: input.longitude, accuracyM: input.accuracy },
    school,
    config.maxGpsAccuracyM,
  );
  if (!location.ok) {
    if (location.reason === "ACCURACY") {
      return reject(
        "ACCURACY",
        `Sinyal GPS kurang akurat (sekitar ${Math.round(location.accuracyM)} m, maksimal ${location.maxAccuracyM} m). Aktifkan GPS/lokasi akurat, pindah ke dekat jendela atau tempat terbuka, lalu coba lagi.`,
        "location",
        { ...sessionInfo, accuracyM: Math.round(location.accuracyM) },
      );
    }
    const ownLocation = !!session.event?.radiusM && session.event.latitude != null;
    return reject(
      "OUTSIDE",
      ownLocation
        ? `Anda berada di luar area kegiatan (sekitar ${Math.round(location.distanceM)} m dari titik ${school.name}, batas ${location.radiusM} m). Absensi hanya bisa dilakukan di lokasi kegiatan.`
        : `Anda berada di luar area sekolah (sekitar ${Math.round(location.distanceM)} m dari titik sekolah, batas ${location.radiusM} m). Absensi hanya bisa dilakukan di sekolah.`,
      "location",
      { ...sessionInfo, distanceM: Math.round(location.distanceM), accuracyM: Math.round(input.accuracy) },
    );
  }

  const eventData = {
    // Dibulatkan ke 7 angka desimal seperti dulu (`toFixed(7)`, kolom numeric(10, 7)). Kolom ini dibaca dan
    // ditulis sebagai angka (mode "number"); Drizzle mengirimnya ke database dengan String().
    latitude: Number(input.latitude.toFixed(7)),
    longitude: Number(input.longitude.toFixed(7)),
    accuracyM: input.accuracy,
    distanceM: location.distanceM,
    insideRadius: true,
    recordedAt: now,
  };
  // 6. Absen selesai
  if (existing) {
    // Tetap minta konfirmasi agar scan yang tidak disengaja tidak langsung mengakhiri kehadiran.
    if (input.mode !== "checkout") {
      return {
        kind: "confirm_checkout",
        checkoutName,
        checkInTime: formatTime(existing.checkInAt!, tz),
        subject,
        confirmToken: checkoutConfirmCode(session, student.id, now),
      };
    }
    await db.transaction(async (tx) => {
      await tx.update(attendance).set({ checkOutAt: now }).where(eq(attendance.id, existing.id));
      await tx.insert(attendanceEvents).values({ ...eventData, attendanceId: existing.id, eventType: "CHECK_OUT" });
    });
    await logAudit({ userId: user.id, action: "ATTENDANCE_CHECK_OUT", entity: "attendance", entityId: existing.id });
    return { kind: "checked_out", checkoutName, time: formatTime(now, tz), subject };
  }

  if (input.mode === "checkout") {
    return fail("INVALID_INPUT", "Anda belum absen masuk di sesi ini.", "scan");
  }

  // 7. Simpan absen masuk dan tentukan status Hadir/Terlambat. Prisma membuat baris absen dan catatan lokasinya
  //    dengan satu `create` bersarang; di Drizzle keduanya ditulis dalam satu transaksi.
  const status = attendanceStatus(times.lateFrom, now, config.lateAfterMinutes);
  try {
    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(attendance)
        .values({ sessionId: session.id, studentId: student.id, checkInAt: now, status })
        .returning({ id: attendance.id });
      await tx.insert(attendanceEvents).values({ ...eventData, attendanceId: row.id, eventType: "CHECK_IN" });
      return row;
    });
    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_CHECK_IN",
      entity: "attendance",
      entityId: created.id,
      detail: { sessionId: session.id, status, distanceM: Math.round(location.distanceM) },
    });
  } catch (error) {
    // Dua permintaan bersamaan (misalnya tombol ditekan dua kali): constraint unik menolak yang kedua.
    if (isUniqueViolation(error, "attendance_session_id_student_id_key")) {
      const again = await findExisting();
      if (again) {
        return {
          kind: "already_checked_in",
          checkoutName,
          status: again.status,
          time: formatTime(again.checkInAt!, tz),
          subject,
          checkoutOpensAt,
        };
      }
    }
    throw error;
  }

  const onTimeUntil = formatTime(times.onTimeUntil, tz, { seconds: true });
  // Jam absen ditampilkan sampai detik jika Terlambat, agar bisa dibandingkan dengan batasnya.
  const time = formatTime(now, tz, { seconds: status === "TERLAMBAT" });
  return { kind: "checked_in", checkoutName, status, time, subject, checkoutOpensAt, onTimeUntil };
}
