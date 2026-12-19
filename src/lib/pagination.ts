// Membagi daftar panjang menjadi beberapa halaman (D-31). Dipakai riwayat kehadiran siswa dan riwayat sesi guru.

/** Jumlah halaman, paling sedikit 1 supaya daftar kosong tetap "Halaman 1 dari 1". */
export function pageCount(total: number, size: number) {
  return Math.max(1, Math.ceil(total / size));
}

/** Isi satu halaman. Nomor halaman di luar batas dipindah ke halaman terdekat yang ada. */
export function pageOf<T>(items: readonly T[], page: number, size: number) {
  const pages = pageCount(items.length, size);
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pages);
  return { page: current, pages, items: items.slice((current - 1) * size, current * size) };
}

/** Mengelompokkan baris dengan kunci yang sama, misalnya per tanggal. Urutan kelompok mengikuti baris pertamanya. */
export function groupBy<T>(items: readonly T[], key: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = groups.get(k);
    if (list) list.push(item);
    else groups.set(k, [item]);
  }
  return [...groups].map(([k, list]) => ({ key: k, items: list }));
}
