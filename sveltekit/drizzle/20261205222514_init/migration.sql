CREATE TYPE "AttendanceMethod" AS ENUM('QR', 'MANUAL');--> statement-breakpoint
CREATE TYPE "AttendanceStatus" AS ENUM('HADIR', 'TERLAMBAT');--> statement-breakpoint
CREATE TYPE "CounselingStatus" AS ENUM('DIPROSES', 'SELESAI');--> statement-breakpoint
CREATE TYPE "EventType" AS ENUM('CHECK_IN', 'CHECK_OUT');--> statement-breakpoint
CREATE TYPE "Gender" AS ENUM('L', 'P');--> statement-breakpoint
CREATE TYPE "LeaveStatus" AS ENUM('PENDING', 'APPROVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "LeaveType" AS ENUM('IZIN', 'SAKIT', 'DISPENSASI');--> statement-breakpoint
CREATE TYPE "Role" AS ENUM('ADMIN', 'TEACHER', 'STUDENT', 'PARENT', 'COUNSELOR');--> statement-breakpoint
CREATE TYPE "SchoolEventType" AS ENUM('LIBUR', 'KEGIATAN');--> statement-breakpoint
CREATE TYPE "SessionStatus" AS ENUM('ACTIVE', 'CLOSED');--> statement-breakpoint
CREATE TYPE "StudentStatus" AS ENUM('AKTIF', 'LULUS', 'PINDAH', 'KELUAR');--> statement-breakpoint
CREATE TYPE "SubjectGroup" AS ENUM('UMUM', 'KEJURUAN');--> statement-breakpoint
CREATE TABLE "academic_years" (
	"id" serial PRIMARY KEY,
	"name" varchar(9) NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "academic_years_date_range_check" CHECK ((end_date > start_date))
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" serial PRIMARY KEY,
	"user_id" integer NOT NULL,
	"name" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_settings" (
	"key" varchar(50) PRIMARY KEY,
	"value" jsonb NOT NULL,
	"updated_at" timestamp(3) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance" (
	"id" serial PRIMARY KEY,
	"session_id" integer NOT NULL,
	"student_id" integer NOT NULL,
	"check_in_at" timestamp(3),
	"check_out_at" timestamp(3),
	"status" "AttendanceStatus" NOT NULL,
	"manual_reason" varchar(200),
	"method" "AttendanceMethod" DEFAULT 'QR'::"AttendanceMethod" NOT NULL,
	CONSTRAINT "attendance_manual_reason_check" CHECK (((method <> 'MANUAL'::"AttendanceMethod") OR (manual_reason IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE "attendance_events" (
	"id" serial PRIMARY KEY,
	"attendance_id" integer NOT NULL,
	"event_type" "EventType" NOT NULL,
	"recorded_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"latitude" numeric(10,7) NOT NULL,
	"longitude" numeric(10,7) NOT NULL,
	"accuracy_m" double precision,
	"distance_m" double precision,
	"inside_radius" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_sessions" (
	"id" serial PRIMARY KEY,
	"teacher_id" integer NOT NULL,
	"schedule_id" integer,
	"qr_token" varchar(100) NOT NULL,
	"opened_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"expires_at" timestamp(3) NOT NULL,
	"status" "SessionStatus" DEFAULT 'ACTIVE'::"SessionStatus" NOT NULL,
	"event_id" integer,
	"session_date" date NOT NULL,
	CONSTRAINT "attendance_sessions_source_check" CHECK (((schedule_id IS NULL) <> (event_id IS NULL)))
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" serial PRIMARY KEY,
	"user_id" integer,
	"action" varchar(50) NOT NULL,
	"entity" varchar(50),
	"entity_id" integer,
	"detail" jsonb,
	"ip_address" varchar(45),
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE "class_enrollments" (
	"id" serial PRIMARY KEY,
	"student_id" integer NOT NULL,
	"class_id" integer NOT NULL,
	"joined_at" date NOT NULL,
	"left_at" date,
	CONSTRAINT "class_enrollments_date_range_check" CHECK (((left_at IS NULL) OR (left_at >= joined_at)))
);
--> statement-breakpoint
CREATE TABLE "classes" (
	"id" serial PRIMARY KEY,
	"academic_year_id" integer NOT NULL,
	"grade" smallint NOT NULL,
	"major_id" integer NOT NULL,
	"section" smallint NOT NULL,
	"name" varchar(30) NOT NULL,
	"homeroom_teacher_id" integer,
	CONSTRAINT "classes_grade_check" CHECK (((grade >= 10) AND (grade <= 13))),
	CONSTRAINT "classes_section_check" CHECK ((section >= 1))
);
--> statement-breakpoint
CREATE TABLE "counseling_notes" (
	"id" serial PRIMARY KEY,
	"student_id" integer NOT NULL,
	"counselor_id" integer NOT NULL,
	"date" date NOT NULL,
	"note" text NOT NULL,
	"status" "CounselingStatus" DEFAULT 'DIPROSES'::"CounselingStatus" NOT NULL,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "counselors" (
	"id" serial PRIMARY KEY,
	"user_id" integer NOT NULL,
	"nip" varchar(30) NOT NULL,
	"name" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leave_requests" (
	"id" serial PRIMARY KEY,
	"student_id" integer NOT NULL,
	"type" "LeaveType" NOT NULL,
	"date_from" date NOT NULL,
	"date_to" date NOT NULL,
	"reason" text NOT NULL,
	"status" "LeaveStatus" DEFAULT 'PENDING'::"LeaveStatus" NOT NULL,
	"reviewed_by" integer,
	"reviewed_at" timestamp(3),
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"created_by" integer NOT NULL,
	CONSTRAINT "leave_requests_date_range_check" CHECK ((date_to >= date_from))
);
--> statement-breakpoint
CREATE TABLE "majors" (
	"id" serial PRIMARY KEY,
	"code" varchar(10) NOT NULL,
	"name" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parents" (
	"id" serial PRIMARY KEY,
	"user_id" integer NOT NULL,
	"name" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schedules" (
	"id" serial PRIMARY KEY,
	"teacher_id" integer NOT NULL,
	"day" smallint NOT NULL,
	"start_time" time(0) NOT NULL,
	"end_time" time(0) NOT NULL,
	"class_id" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"semester_id" integer NOT NULL,
	"subject_id" integer NOT NULL,
	CONSTRAINT "schedules_time_range_check" CHECK ((end_time > start_time))
);
--> statement-breakpoint
CREATE TABLE "school_event_classes" (
	"event_id" integer,
	"class_id" integer,
	CONSTRAINT "school_event_classes_pkey" PRIMARY KEY("event_id","class_id")
);
--> statement-breakpoint
CREATE TABLE "school_events" (
	"id" serial PRIMARY KEY,
	"name" varchar(100) NOT NULL,
	"type" "SchoolEventType" NOT NULL,
	"date_from" date NOT NULL,
	"date_to" date NOT NULL,
	"teacher_id" integer,
	"start_time" time(0),
	"end_time" time(0),
	"latitude" numeric(10,7),
	"longitude" numeric(10,7),
	"radius_m" integer,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "school_events_date_range_check" CHECK ((date_to >= date_from))
);
--> statement-breakpoint
CREATE TABLE "school_locations" (
	"id" serial PRIMARY KEY,
	"name" varchar(100) NOT NULL,
	"latitude" numeric(10,7) NOT NULL,
	"longitude" numeric(10,7) NOT NULL,
	"radius_m" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "semesters" (
	"id" serial PRIMARY KEY,
	"academic_year_id" integer NOT NULL,
	"number" smallint NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	CONSTRAINT "semesters_date_range_check" CHECK ((end_date >= start_date)),
	CONSTRAINT "semesters_number_check" CHECK ((number = ANY (ARRAY[1, 2])))
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" serial PRIMARY KEY,
	"user_id" integer NOT NULL,
	"parent_id" integer,
	"nis" varchar(30) NOT NULL,
	"name" varchar(100) NOT NULL,
	"entry_year" smallint,
	"gender" "Gender",
	"nisn" varchar(10),
	"status" "StudentStatus" DEFAULT 'AKTIF'::"StudentStatus" NOT NULL,
	CONSTRAINT "students_nisn_check" CHECK (((nisn IS NULL) OR ((nisn)::text ~ '^[0-9]{10}$'::text)))
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" serial PRIMARY KEY,
	"name" varchar(100) NOT NULL,
	"name_key" varchar(100) NOT NULL,
	"code" varchar(20),
	"group" "SubjectGroup" DEFAULT 'UMUM'::"SubjectGroup" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teachers" (
	"id" serial PRIMARY KEY,
	"user_id" integer NOT NULL,
	"nip" varchar(30) NOT NULL,
	"name" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY,
	"username" varchar(50) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "Role" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"must_change_password" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "academic_years_name_key" ON "academic_years" ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "admins_user_id_key" ON "admins" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_session_id_student_id_key" ON "attendance" ("session_id","student_id");--> statement-breakpoint
CREATE INDEX "attendance_student_id_check_in_at_idx" ON "attendance" ("student_id","check_in_at");--> statement-breakpoint
CREATE INDEX "attendance_events_attendance_id_recorded_at_idx" ON "attendance_events" ("attendance_id","recorded_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_sessions_event_id_session_date_key" ON "attendance_sessions" ("event_id","session_date");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_sessions_qr_token_key" ON "attendance_sessions" ("qr_token");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_sessions_schedule_id_session_date_key" ON "attendance_sessions" ("schedule_id","session_date");--> statement-breakpoint
CREATE INDEX "attendance_sessions_session_date_idx" ON "attendance_sessions" ("session_date");--> statement-breakpoint
CREATE INDEX "attendance_sessions_status_expires_at_idx" ON "attendance_sessions" ("status","expires_at");--> statement-breakpoint
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "class_enrollments_class_id_joined_at_idx" ON "class_enrollments" ("class_id","joined_at");--> statement-breakpoint
CREATE INDEX "class_enrollments_student_id_joined_at_idx" ON "class_enrollments" ("student_id","joined_at");--> statement-breakpoint
CREATE UNIQUE INDEX "classes_academic_year_id_name_key" ON "classes" ("academic_year_id","name");--> statement-breakpoint
CREATE INDEX "classes_homeroom_teacher_id_idx" ON "classes" ("homeroom_teacher_id");--> statement-breakpoint
CREATE INDEX "counseling_notes_student_id_date_idx" ON "counseling_notes" ("student_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "counselors_nip_key" ON "counselors" ("nip");--> statement-breakpoint
CREATE UNIQUE INDEX "counselors_user_id_key" ON "counselors" ("user_id");--> statement-breakpoint
CREATE INDEX "leave_requests_student_id_date_from_idx" ON "leave_requests" ("student_id","date_from");--> statement-breakpoint
CREATE UNIQUE INDEX "majors_code_key" ON "majors" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "parents_user_id_key" ON "parents" ("user_id");--> statement-breakpoint
CREATE INDEX "schedules_class_id_day_idx" ON "schedules" ("class_id","day");--> statement-breakpoint
CREATE INDEX "schedules_semester_id_day_idx" ON "schedules" ("semester_id","day");--> statement-breakpoint
CREATE INDEX "schedules_teacher_id_day_idx" ON "schedules" ("teacher_id","day");--> statement-breakpoint
CREATE INDEX "school_event_classes_class_id_idx" ON "school_event_classes" ("class_id");--> statement-breakpoint
CREATE INDEX "school_events_date_from_date_to_idx" ON "school_events" ("date_from","date_to");--> statement-breakpoint
CREATE UNIQUE INDEX "school_locations_single_active_key" ON "school_locations" ((true)) WHERE is_active;--> statement-breakpoint
CREATE UNIQUE INDEX "semesters_academic_year_id_number_key" ON "semesters" ("academic_year_id","number");--> statement-breakpoint
CREATE INDEX "semesters_start_date_idx" ON "semesters" ("start_date");--> statement-breakpoint
CREATE UNIQUE INDEX "students_nis_key" ON "students" ("nis");--> statement-breakpoint
CREATE UNIQUE INDEX "students_nisn_key" ON "students" ("nisn");--> statement-breakpoint
CREATE UNIQUE INDEX "students_user_id_key" ON "students" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_name_key_key" ON "subjects" ("name_key");--> statement-breakpoint
CREATE UNIQUE INDEX "teachers_nip_key" ON "teachers" ("nip");--> statement-breakpoint
CREATE UNIQUE INDEX "teachers_user_id_key" ON "teachers" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_key" ON "users" ("username");--> statement-breakpoint
ALTER TABLE "admins" ADD CONSTRAINT "admins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "attendance_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance_events" ADD CONSTRAINT "attendance_events_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "attendance"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "school_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_schedule_id_fkey" FOREIGN KEY ("schedule_id") REFERENCES "schedules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_homeroom_teacher_id_fkey" FOREIGN KEY ("homeroom_teacher_id") REFERENCES "teachers"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_major_id_fkey" FOREIGN KEY ("major_id") REFERENCES "majors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "counseling_notes" ADD CONSTRAINT "counseling_notes_counselor_id_fkey" FOREIGN KEY ("counselor_id") REFERENCES "counselors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "counseling_notes" ADD CONSTRAINT "counseling_notes_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "counselors" ADD CONSTRAINT "counselors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "parents" ADD CONSTRAINT "parents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_semester_id_fkey" FOREIGN KEY ("semester_id") REFERENCES "semesters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "school_event_classes" ADD CONSTRAINT "school_event_classes_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "school_event_classes" ADD CONSTRAINT "school_event_classes_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "school_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "school_events" ADD CONSTRAINT "school_events_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "semesters" ADD CONSTRAINT "semesters_academic_year_id_fkey" FOREIGN KEY ("academic_year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "parents"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "teachers" ADD CONSTRAINT "teachers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;