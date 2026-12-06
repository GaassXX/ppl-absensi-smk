// Lokasi sekolah (S1-07, MG-10), dari src/app/admin/lokasi/actions.ts. Bagian yang dipakai form tambah dan ubah.

export function readLocationForm(formData: FormData) {
  return {
    name: formData.get("name"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    radiusM: formData.get("radiusM"),
    isActive: formData.get("isActive"),
  };
}

/** Dibulatkan 7 angka di belakang koma seperti kolom numeric(10, 7), sama dengan `toFixed(7)` di aplikasi lama. */
export const toCoordinate = (n: number) => Number(n.toFixed(7));

/** Pesan setelah lokasi disimpan. Menyebut lokasi aktif sebelumnya jika ikut dinonaktifkan. */
export function savedMessage(data: { name: string; radiusM: number; isActive: boolean }, verb: string, replaced: string | null) {
  if (!data.isActive) return `Lokasi ${data.name} ${verb}, tidak dipakai untuk absensi.`;
  return `Lokasi ${data.name} ${verb} dan dipakai untuk absensi, dengan radius ${data.radiusM} meter.${replaced ? ` ${replaced} tidak dipakai lagi.` : ""}`;
}
