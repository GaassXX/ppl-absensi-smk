// Segmen `[id]` di alamat halaman, pengganti pola `parseId(...)` + `notFound()` di aplikasi Next.js.
import { error } from "@sveltejs/kit";
import { parseId } from "#lib/params.js";

/** Id dari segmen alamat, atau halaman 404 jika bukan angka positif. */
export function requireId(value: string): number {
  const id = parseId(value);
  if (!id) error(404, "Halaman tidak ditemukan");
  return id;
}

/** Data hasil query, atau halaman 404 jika tidak ada. */
export function found<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) error(404, "Halaman tidak ditemukan");
  return value;
}
