ALTER TABLE "attendance_sessions" ADD COLUMN "class_id" integer;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD COLUMN "start_time" time(0);--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD COLUMN "end_time" time(0);--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_sessions_class_id_session_date_key" ON "attendance_sessions" ("class_id","session_date");--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_daily_hours_check" CHECK (((class_id IS NULL) OR ((start_time IS NOT NULL) AND (end_time IS NOT NULL) AND (end_time > start_time))));--> statement-breakpoint
ALTER TABLE "attendance_sessions" DROP CONSTRAINT "attendance_sessions_source_check", ADD CONSTRAINT "attendance_sessions_source_check" CHECK ((num_nonnulls(schedule_id, event_id, class_id) = 1));