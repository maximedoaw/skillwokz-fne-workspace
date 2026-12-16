CREATE TABLE "beneficiary_cv" (
	"user_id" text PRIMARY KEY,
	"file_key" text NOT NULL UNIQUE,
	"file_name" text NOT NULL,
	"file_size" integer NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "beneficiary_cv" ADD CONSTRAINT "beneficiary_cv_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;