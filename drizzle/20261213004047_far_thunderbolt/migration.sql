CREATE TABLE "beneficiary_profile" (
	"user_id" text PRIMARY KEY,
	"data" jsonb NOT NULL,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "beneficiary_profile" ADD CONSTRAINT "beneficiary_profile_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;