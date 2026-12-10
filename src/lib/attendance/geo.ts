// Geofencing (FR-06): jarak dua titik di permukaan bumi dengan rumus Haversine.

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export type Point = { latitude: number; longitude: number };

/** Jarak dalam meter. */
export function haversineDistanceM(a: Point, b: Point) {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type LocationCheck =
  | { ok: true; distanceM: number }
  | { ok: false; reason: "ACCURACY"; accuracyM: number; maxAccuracyM: number }
  | { ok: false; reason: "OUTSIDE"; distanceM: number; radiusM: number };

/**
 * Memeriksa lokasi siswa terhadap lokasi sekolah.
 * Akurasi diperiksa lebih dulu: posisi dengan akurasi buruk tidak bisa dipercaya
 * walaupun titiknya kebetulan berada di dalam radius.
 */
export function checkLocation(
  position: Point & { accuracyM: number },
  school: Point & { radiusM: number },
  maxAccuracyM: number,
): LocationCheck {
  if (!(position.accuracyM <= maxAccuracyM)) {
    return { ok: false, reason: "ACCURACY", accuracyM: position.accuracyM, maxAccuracyM };
  }
  const distanceM = haversineDistanceM(position, school);
  if (distanceM > school.radiusM) {
    return { ok: false, reason: "OUTSIDE", distanceM, radiusM: school.radiusM };
  }
  return { ok: true, distanceM };
}

// ---------------------------------------------------------------- Lokasi yang perlu dicek guru

/** Satu catatan lokasi absen (masuk atau selesai) yang tersimpan di `attendance_events`. */
export type RecordedLocation = Point & { accuracyM: number | null; distanceM: number | null };

/** Akurasi di bawah ini tidak mungkin dari GPS HP: GPS asli selalu meleset beberapa meter. */
export const MIN_REAL_ACCURACY_M = 1;
/** Jarak ke titik pusat di bawah ini berarti koordinatnya hampir pasti disalin dari titik sekolah. */
export const EXACT_CENTER_M = 0.5;

const meters = (m: number) => `${String(Math.round(m * 10) / 10).replace(".", ",")} m`;

/**
 * Alasan lokasi absen setiap siswa perlu dicek guru, per id siswa. Hanya siswa yang punya alasan yang ada di hasil.
 *
 * Posisi GPS dibaca di HP siswa, jadi server tidak bisa membuktikan siswa benar-benar di sekolah. Uji coba
 * 10 Desember 2026 berhasil absen dari jarak 7,7 km dengan mengirim koordinat titik sekolah dan akurasi 0 m.
 * Aplikasi pemalsu lokasi dan kiriman buatan tangan sering meninggalkan jejak yang tidak mungkin dari GPS asli:
 * akurasi di bawah 1 m, titik yang tepat di pusat lokasi, atau koordinat yang sama persis dengan siswa lain (dengan
 * 7 angka desimal, dua HP yang berdampingan pun hampir pasti berbeda). Absen tidak ditolak, karena ini hanya dugaan;
 * guru memastikan siswanya ada di kelas. Koordinatnya sendiri tidak ditampilkan (data lokasi siswa bersifat pribadi).
 */
export function locationFlags(students: { id: number; locations: RecordedLocation[] }[]) {
  const key = (p: Point) => `${p.latitude},${p.longitude}`;
  const idsAt = new Map<string, Set<number>>();
  for (const s of students) {
    for (const p of s.locations) idsAt.set(key(p), (idsAt.get(key(p)) ?? new Set()).add(s.id));
  }

  const result = new Map<number, string[]>();
  for (const s of students) {
    const reasons = new Set<string>();
    for (const p of s.locations) {
      if (p.accuracyM !== null && p.accuracyM < MIN_REAL_ACCURACY_M) {
        reasons.add(`Akurasi GPS tertulis ${meters(p.accuracyM)}, padahal GPS asli selalu meleset beberapa meter.`);
      }
      if (p.distanceM !== null && p.distanceM < EXACT_CENTER_M) {
        reasons.add("Tepat di titik pusat lokasi absen. GPS asli hampir tidak pernah setepat ini.");
      }
      // Nama siswa lain tidak disebut, supaya baris ini tidak memuat nama orang lain. Baris mereka ikut ditandai.
      const same = [...(idsAt.get(key(p)) ?? [])].filter((id) => id !== s.id).length;
      if (same > 0) reasons.add(`Koordinatnya sama persis dengan ${same} siswa lain di sesi ini.`);
    }
    if (reasons.size > 0) result.set(s.id, [...reasons]);
  }
  return result;
}
