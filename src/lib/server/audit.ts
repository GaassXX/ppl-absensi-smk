// Pencatatan aktivitas pengguna (FR-18, NFR-07), disalin dari src/lib/audit.ts.
// Jangan pernah memasukkan password, hash, atau token ke `detail`.
import { getRequestEvent } from "$app/server";
import { db } from "./db.js";
import { logger } from "./logger.js";
import { auditLogs, type JsonValue } from "./schema.js";

export type AuditAction = "LOGIN" | "LOGIN_FAILED" | "LOGIN_BLOCKED" | "LOGOUT" | (string & {}); // aksi lain, misalnya STUDENT_CREATE

/**
 * Isi `detail`, pengganti `Prisma.InputJsonValue`: seperti JsonValue, tetapi isian objek boleh `undefined`
 * (misalnya hasil validasi zod dengan isian opsional). Isian `undefined` tidak ikut tersimpan.
 */
export type AuditDetail = string | number | boolean | null | undefined | AuditDetail[] | { [key: string]: AuditDetail };

type AuditInput = {
  userId?: number | null;
  action: AuditAction;
  entity?: string;
  entityId?: number;
  detail?: AuditDetail;
};

/**
 * Alamat IP pengirim. Header proxy didahulukan seperti di aplikasi lama. Tanpa proxy, Next.js mengisi
 * x-forwarded-for sendiri, sedangkan SvelteKit tidak, jadi alamat koneksinya dipakai sebagai cadangan.
 */
function getClientIp() {
  let event;
  try {
    event = getRequestEvent();
  } catch {
    return null; // di luar request, misalnya pembersihan lampiran terjadwal
  }
  const forwarded = event.request.headers.get("x-forwarded-for");
  const fromHeader = forwarded?.split(",")[0]?.trim() || event.request.headers.get("x-real-ip");
  if (fromHeader) return fromHeader;
  try {
    return event.getClientAddress();
  } catch {
    return null;
  }
}

/** Menyimpan audit log. Kegagalan mencatat tidak boleh menggagalkan aksi utama. */
export async function logAudit(input: AuditInput) {
  try {
    await db.insert(auditLogs).values({
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      // JSON.stringify membuang isian `undefined`, sama dengan Prisma.
      detail: input.detail as JsonValue | undefined,
      ipAddress: getClientIp(),
    });
  } catch (error) {
    logger.error({ err: error, action: input.action }, "Gagal menyimpan audit log");
  }
}
