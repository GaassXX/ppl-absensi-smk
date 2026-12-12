CREATE TABLE "leave_concerns" (
	"id" serial PRIMARY KEY,
	"leave_request_id" integer NOT NULL,
	"teacher_id" integer NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "leave_concerns_leave_request_id_teacher_id_key" ON "leave_concerns" ("leave_request_id","teacher_id");--> statement-breakpoint
ALTER TABLE "leave_concerns" ADD CONSTRAINT "leave_concerns_leave_request_id_fkey" FOREIGN KEY ("leave_request_id") REFERENCES "leave_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "leave_concerns" ADD CONSTRAINT "leave_concerns_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teachers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;