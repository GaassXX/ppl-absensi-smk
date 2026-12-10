// Membaca posisi GPS di browser. Dipakai saat absen dan saat pemantauan berkala.

export type Position = { latitude: number; longitude: number; accuracy: number; takenAt: number };

/** Penyebab lokasi tidak terbaca, untuk indikator GPS di halaman scan. */
export type GpsIssue = "insecure" | "denied" | "unavailable" | "timeout" | "unknown";

/**
 * Memantau posisi GPS terus-menerus (dipakai indikator GPS di halaman scan). Mengembalikan fungsi untuk berhenti.
 * Posisi yang dikirim saat absen tetap diambil baru lewat `getPosition`.
 */
export function watchPosition(onPosition: (position: Position) => void, onIssue: (issue: GpsIssue) => void): () => void {
  if (!window.isSecureContext || !navigator.geolocation) {
    onIssue("insecure");
    return () => {};
  }
  const issues: Record<number, GpsIssue> = { 1: "denied", 2: "unavailable", 3: "timeout" };
  const id = navigator.geolocation.watchPosition(
    (p) =>
      onPosition({
        latitude: p.coords.latitude,
        longitude: p.coords.longitude,
        accuracy: p.coords.accuracy,
        takenAt: Date.now(),
      }),
    (err) => onIssue(issues[err.code] ?? "unknown"),
    { enableHighAccuracy: true, timeout: 30_000, maximumAge: 5_000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

export function getPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext || !navigator.geolocation) {
      reject(new Error("Lokasi hanya bisa dibaca lewat HTTPS. Buka aplikasi lewat alamat https://."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          accuracy: p.coords.accuracy,
          takenAt: Date.now(),
        }),
      (err) => {
        const messages: Record<number, string> = {
          1: "Izin lokasi ditolak. Buka pengaturan browser, izinkan akses lokasi untuk situs ini, lalu coba lagi.",
          2: "Lokasi tidak tersedia. Pastikan GPS/lokasi di HP sudah aktif.",
          3: "Terlalu lama mencari lokasi. Pindah ke dekat jendela atau tempat terbuka, lalu coba lagi.",
        };
        reject(new Error(messages[err.code] ?? "Gagal membaca lokasi."));
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  });
}
