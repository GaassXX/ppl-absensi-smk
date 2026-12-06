-- Aturan yang tidak bisa ditulis di skema Drizzle (ditulis manual). Isinya sama dengan bagian akhir
-- migrasi Prisma `20261203070000_iterasi_4_data_master`. Aturan CHECK dan index unik sebagian sudah ada
-- di skema (src/lib/server/schema.ts), jadi sudah dibuat migrasi `init`.

-- Riwayat kelas: rentang tanggal milik satu siswa tidak boleh tumpang tindih (siswa hanya di satu kelas
-- pada satu tanggal). Butuh ekstensi btree_gist supaya `student_id WITH =` bisa dipakai di index GiST.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_no_overlap"
  EXCLUDE USING gist ("student_id" WITH =, daterange("joined_at", "left_at", '[]') WITH &&);
