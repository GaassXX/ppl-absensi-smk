-- CreateEnum
CREATE TYPE "AttendanceMethod" AS ENUM ('QR', 'MANUAL');

-- CreateEnum
CREATE TYPE "SchoolEventType" AS ENUM ('LIBUR', 'KEGIATAN');

-- CreateEnum
CREATE TYPE "CounselingStatus" AS ENUM ('DIPROSES', 'SELESAI');

-- AlterEnum
ALTER TYPE "LeaveType" ADD VALUE 'DISPENSASI';

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'COUNSELOR';

-- AlterTable
ALTER TABLE "attendance" ADD COLUMN     "manual_reason" VARCHAR(200),
ADD COLUMN     "method" "AttendanceMethod" NOT NULL DEFAULT 'QR';

-- AlterTable
ALTER TABLE "attendance_sessions" ADD COLUMN     "event_id" INTEGER,
ALTER COLUMN "schedule_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "counselors" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "nip" VARCHAR(30) NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "counselors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "homerooms" (
    "id" SERIAL NOT NULL,
    "class_name" VARCHAR(30) NOT NULL,
    "teacher_id" INTEGER NOT NULL,

    CONSTRAINT "homerooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_events" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "type" "SchoolEventType" NOT NULL,
    "date_from" DATE NOT NULL,
    "date_to" DATE NOT NULL,
    "class_names" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "teacher_id" INTEGER,
    "start_time" TIME(0),
    "end_time" TIME(0),
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "radius_m" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_settings" (
    "key" VARCHAR(50) NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "counseling_notes" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "counselor_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "note" TEXT NOT NULL,
    "status" "CounselingStatus" NOT NULL DEFAULT 'DIPROSES',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "counseling_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "counselors_user_id_key" ON "counselors"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "counselors_nip_key" ON "counselors"("nip");

-- CreateIndex
CREATE UNIQUE INDEX "homerooms_class_name_key" ON "homerooms"("class_name");

-- CreateIndex
CREATE INDEX "homerooms_teacher_id_idx" ON "homerooms"("teacher_id");

-- CreateIndex
CREATE INDEX "school_events_date_from_date_to_idx" ON "school_events"("date_from", "date_to");

-- CreateIndex
CREATE INDEX "counseling_notes_student_id_date_idx" ON "counseling_notes"("student_id", "date");

-- CreateIndex
CREATE INDEX "attendance_sessions_event_id_opened_at_idx" ON "attendance_sessions"("event_id", "opened_at");

-- AddForeignKey
ALTER TABLE "counselors" ADD CONSTRAINT "counselors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "homerooms" ADD CONSTRAINT "homerooms_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_events" ADD CONSTRAINT "school_events_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "school_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counseling_notes" ADD CONSTRAINT "counseling_notes_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counseling_notes" ADD CONSTRAINT "counseling_notes_counselor_id_fkey" FOREIGN KEY ("counselor_id") REFERENCES "counselors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Aturan yang tidak bisa dinyatakan di schema Prisma (ditulis manual).

-- Satu sesi absensi milik tepat satu sumber: jadwal pelajaran ATAU kegiatan sekolah.
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_source_check"
  CHECK (("schedule_id" IS NULL) <> ("event_id" IS NULL));

-- Absen manual wajib menyertakan alasan.
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_manual_reason_check"
  CHECK ("method" <> 'MANUAL' OR "manual_reason" IS NOT NULL);

-- Rentang tanggal kegiatan tidak boleh terbalik.
ALTER TABLE "school_events" ADD CONSTRAINT "school_events_date_range_check"
  CHECK ("date_to" >= "date_from");
