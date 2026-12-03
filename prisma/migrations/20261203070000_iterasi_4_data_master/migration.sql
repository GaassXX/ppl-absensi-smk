-- Iterasi 4: data master (tahun ajaran, semester, jurusan, kelas, mapel, riwayat kelas).
-- Lihat docs/rencana-iterasi-4.md bagian 5.
--
-- Migrasi ini mengganti kolom teks kelas/mapel dengan relasi dan TIDAK memindahkan data lama
-- (keputusan D-06). Jalankan di database kosong:
--   npx prisma migrate reset
--   npx prisma db seed

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "students") OR EXISTS (SELECT 1 FROM "schedules")
     OR EXISTS (SELECT 1 FROM "attendance_sessions") OR EXISTS (SELECT 1 FROM "leave_requests") THEN
    RAISE EXCEPTION 'Migrasi iterasi_4_data_master butuh database kosong. Jalankan: npx prisma migrate reset, lalu npx prisma db seed';
  END IF;
END $$;

-- CreateEnum
CREATE TYPE "StudentStatus" AS ENUM ('AKTIF', 'LULUS', 'PINDAH', 'KELUAR');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('L', 'P');

-- CreateEnum
CREATE TYPE "SubjectGroup" AS ENUM ('UMUM', 'KEJURUAN');

-- AlterEnum
BEGIN;
CREATE TYPE "EventType_new" AS ENUM ('CHECK_IN', 'CHECK_OUT');
ALTER TABLE "attendance_events" ALTER COLUMN "event_type" TYPE "EventType_new" USING ("event_type"::text::"EventType_new");
ALTER TYPE "EventType" RENAME TO "EventType_old";
ALTER TYPE "EventType_new" RENAME TO "EventType";
DROP TYPE "public"."EventType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "homerooms" DROP CONSTRAINT "homerooms_teacher_id_fkey";

-- DropIndex
DROP INDEX "attendance_sessions_event_id_opened_at_idx";

-- DropIndex
DROP INDEX "attendance_sessions_schedule_id_opened_at_idx";

-- DropIndex
DROP INDEX "schedules_class_name_day_idx";

-- DropIndex
DROP INDEX "students_class_name_idx";

-- AlterTable
ALTER TABLE "attendance" DROP COLUMN "monitoring_status";

-- AlterTable
ALTER TABLE "attendance_sessions" ADD COLUMN     "session_date" DATE NOT NULL;

-- AlterTable
ALTER TABLE "leave_requests" ADD COLUMN     "created_by" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "schedules" DROP COLUMN "class_name",
DROP COLUMN "subject",
ADD COLUMN     "class_id" INTEGER NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "semester_id" INTEGER NOT NULL,
ADD COLUMN     "subject_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "school_events" DROP COLUMN "class_names";

-- AlterTable
ALTER TABLE "students" DROP COLUMN "class_name",
ADD COLUMN     "entry_year" SMALLINT,
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "nisn" VARCHAR(10),
ADD COLUMN     "status" "StudentStatus" NOT NULL DEFAULT 'AKTIF';

-- DropTable
DROP TABLE "homerooms";

-- DropEnum
DROP TYPE "MonitoringStatus";

-- CreateTable
CREATE TABLE "academic_years" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(9) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "academic_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "semesters" (
    "id" SERIAL NOT NULL,
    "academic_year_id" INTEGER NOT NULL,
    "number" SMALLINT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,

    CONSTRAINT "semesters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "majors" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(10) NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "majors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classes" (
    "id" SERIAL NOT NULL,
    "academic_year_id" INTEGER NOT NULL,
    "grade" SMALLINT NOT NULL,
    "major_id" INTEGER NOT NULL,
    "section" SMALLINT NOT NULL,
    "name" VARCHAR(30) NOT NULL,
    "homeroom_teacher_id" INTEGER,

    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_enrollments" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,
    "joined_at" DATE NOT NULL,
    "left_at" DATE,

    CONSTRAINT "class_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "name_key" VARCHAR(100) NOT NULL,
    "code" VARCHAR(20),
    "group" "SubjectGroup" NOT NULL DEFAULT 'UMUM',
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_event_classes" (
    "event_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,

    CONSTRAINT "school_event_classes_pkey" PRIMARY KEY ("event_id","class_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_name_key" ON "academic_years"("name");

-- CreateIndex
CREATE INDEX "semesters_start_date_idx" ON "semesters"("start_date");

-- CreateIndex
CREATE UNIQUE INDEX "semesters_academic_year_id_number_key" ON "semesters"("academic_year_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "majors_code_key" ON "majors"("code");

-- CreateIndex
CREATE INDEX "classes_homeroom_teacher_id_idx" ON "classes"("homeroom_teacher_id");

-- CreateIndex
CREATE UNIQUE INDEX "classes_academic_year_id_name_key" ON "classes"("academic_year_id", "name");

-- CreateIndex
CREATE INDEX "class_enrollments_student_id_joined_at_idx" ON "class_enrollments"("student_id", "joined_at");

-- CreateIndex
CREATE INDEX "class_enrollments_class_id_joined_at_idx" ON "class_enrollments"("class_id", "joined_at");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_name_key_key" ON "subjects"("name_key");

-- CreateIndex
CREATE INDEX "school_event_classes_class_id_idx" ON "school_event_classes"("class_id");

-- CreateIndex
CREATE INDEX "attendance_sessions_session_date_idx" ON "attendance_sessions"("session_date");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_sessions_schedule_id_session_date_key" ON "attendance_sessions"("schedule_id", "session_date");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_sessions_event_id_session_date_key" ON "attendance_sessions"("event_id", "session_date");

-- CreateIndex
CREATE INDEX "schedules_semester_id_day_idx" ON "schedules"("semester_id", "day");

-- CreateIndex
CREATE INDEX "schedules_class_id_day_idx" ON "schedules"("class_id", "day");

-- CreateIndex
CREATE UNIQUE INDEX "students_nisn_key" ON "students"("nisn");

-- AddForeignKey
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classes" ADD CONSTRAINT "classes_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classes" ADD CONSTRAINT "classes_major_id_fkey" FOREIGN KEY ("major_id") REFERENCES "majors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classes" ADD CONSTRAINT "classes_homeroom_teacher_id_fkey" FOREIGN KEY ("homeroom_teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "semesters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_event_classes" ADD CONSTRAINT "school_event_classes_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "school_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_event_classes" ADD CONSTRAINT "school_event_classes_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Aturan yang tidak bisa dinyatakan di schema Prisma (ditulis manual).

-- Rentang tanggal tahun ajaran dan semester tidak boleh terbalik; semester hanya 1 (Ganjil) atau 2 (Genap).
ALTER TABLE "academic_years" ADD CONSTRAINT "academic_years_date_range_check"
  CHECK ("end_date" > "start_date");
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_number_check"
  CHECK ("number" IN (1, 2));
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_date_range_check"
  CHECK ("end_date" >= "start_date");

-- Tingkat kelas 10 sampai 13 (SMK 4 tahun), nomor rombel mulai dari 1.
ALTER TABLE "classes" ADD CONSTRAINT "classes_grade_check"
  CHECK ("grade" BETWEEN 10 AND 13);
ALTER TABLE "classes" ADD CONSTRAINT "classes_section_check"
  CHECK ("section" >= 1);

-- Riwayat kelas: tanggal keluar tidak sebelum tanggal masuk, dan rentang tanggal milik
-- satu siswa tidak boleh tumpang tindih (siswa hanya di satu kelas pada satu tanggal).
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_date_range_check"
  CHECK ("left_at" IS NULL OR "left_at" >= "joined_at");
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_no_overlap"
  EXCLUDE USING gist ("student_id" WITH =, daterange("joined_at", "left_at", '[]') WITH &&);

-- NISN selalu 10 digit angka.
ALTER TABLE "students" ADD CONSTRAINT "students_nisn_check"
  CHECK ("nisn" IS NULL OR "nisn" ~ '^[0-9]{10}$');

-- Jam selesai jadwal setelah jam mulai.
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_time_range_check"
  CHECK ("end_time" > "start_time");

-- Rentang tanggal izin tidak boleh terbalik (DB-10).
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_date_range_check"
  CHECK ("date_to" >= "date_from");

-- Hanya satu lokasi sekolah yang aktif (DB-09).
CREATE UNIQUE INDEX "school_locations_single_active_key" ON "school_locations" ((true)) WHERE "is_active";
