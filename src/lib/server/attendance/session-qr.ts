// Gambar QR sesi yang sedang berjalan, untuk layar sesi guru dan (absen harian, D-28) layar sesi Admin TU.
// Isi QR: alamat halaman absen siswa beserta kode yang berganti setiap 30 detik (I4-21), sehingga bisa dipindai juga
// dengan aplikasi kamera HP. Gambarnya dibuat di server (data URL). Halaman memuat ulang data tepat saat QR berganti
// (`msLeft`).
import QRCode from "qrcode";
import { buildAttendanceUrl } from "#lib/attendance/rules.js";
import { QR_PERIOD_MS, currentQrCode } from "./qr-code.js";
import { getAppOrigin } from "./session.js";

export async function sessionQr(session: { id: number; qrToken: string }, url: URL) {
  const current = currentQrCode(session);
  return {
    image: await QRCode.toDataURL(buildAttendanceUrl(getAppOrigin(url), current.code), {
      width: 640,
      margin: 1,
      errorCorrectionLevel: "M",
    }),
    msLeft: current.msLeft,
    periodSeconds: QR_PERIOD_MS / 1000,
  };
}

export type SessionQr = Awaited<ReturnType<typeof sessionQr>>;
