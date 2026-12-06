CREATE TABLE "leave_attachments" (
	"id" serial PRIMARY KEY,
	"leave_request_id" integer NOT NULL,
	"file_name" varchar(100) NOT NULL,
	"mime_type" varchar(50) NOT NULL,
	"size_bytes" integer NOT NULL,
	"uploaded_by" integer NOT NULL,
	"uploaded_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"deleted_at" timestamp(3)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "leave_attachments_leave_request_id_key" ON "leave_attachments" ("leave_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "leave_attachments_file_name_key" ON "leave_attachments" ("file_name");--> statement-breakpoint
ALTER TABLE "leave_attachments" ADD CONSTRAINT "leave_attachments_leave_request_id_fkey" FOREIGN KEY ("leave_request_id") REFERENCES "leave_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "leave_attachments" ADD CONSTRAINT "leave_attachments_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;