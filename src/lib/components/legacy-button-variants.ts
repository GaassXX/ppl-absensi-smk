// `buttonVariants` tanpa penggabungan kelas (MG-16), untuk tautan dan tombol form yang di aplikasi lama memakai
// `buttonVariants(...)` langsung, tanpa `cn`. Di sana kelas yang bertabrakan tidak dibuang, dan urutan CSS yang menentukan:
// - varian `outline`: `border-transparent` dari kelas dasar menang atas `border-border`, jadi garis tepinya tidak terlihat;
// - ukuran `sm`: ikon tetap 16 px (`size-4`, bukan `size-3.5`) dan sudutnya 12 px (`rounded-lg`, bukan 9,6 px).
// `buttonVariants` di aplikasi ini (tailwind-variants) selalu menggabungkan kelas, jadi tampilannya akan berbeda.
// Versi ini menyusun kelas dengan urutan yang sama dengan cva (dasar, varian, ukuran, kelas tambahan) tanpa penggabungan.
// `<Button>` tetap memakai `buttonVariants`, karena di aplikasi lama kelasnya juga digabung (`cn`).
// Dicatat di daftar bug lama (docs/6-migrasi-sveltekit.md bagian 9), untuk diputuskan setelah peralihan.
import { tv } from "tailwind-variants";
import { buttonVariants } from "#lib/components/ui/button/index.js";

export const legacyButtonVariants = tv({ extend: buttonVariants }, { twMerge: false });
